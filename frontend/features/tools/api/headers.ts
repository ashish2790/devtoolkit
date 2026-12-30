import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";

export type HeaderOptions = { redact: boolean };
export type Header = { name: string; value: string };
type Level = "OK" | "Info" | "Warning" | "Problem";
type Finding = { level: Level; text: string };

const STATUS_LINE = /^HTTP\/[\d.]+\s+(\d{3})(?:\s+(.*))?$/i;
const REQUEST_LINE = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE|CONNECT)\s+(\S+)(?:\s+HTTP\/[\d.]+)?$/i;
const HEADER = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+)\s*:\s*(.*)$/;

export function parseHeaders(text: string): {
  start?: { kind: "status"; code: number; reason: string } | { kind: "request"; method: string; target: string };
  headers: Header[];
  invalid: number[];
} {
  const headers: Header[] = [];
  const invalid: number[] = [];
  let start: ReturnType<typeof parseHeaders>["start"];

  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    if (/^[ \t]/.test(raw) && headers.length) {
      headers[headers.length - 1].value += ` ${raw.trim()}`; // obsolete line folding
      return;
    }
    const line = raw.trim();
    const status = STATUS_LINE.exec(line);
    if (status && !headers.length) {
      start = { kind: "status", code: Number(status[1]), reason: status[2] ?? "" };
      return;
    }
    const request = REQUEST_LINE.exec(line);
    if (request && !headers.length) {
      start = { kind: "request", method: request[1].toUpperCase(), target: request[2] };
      return;
    }
    const m = HEADER.exec(line);
    if (m) headers.push({ name: m[1], value: m[2].trim() });
    else invalid.push(i + 1);
  });
  return { start, headers, invalid };
}

const SECRET_HEADERS = new Set(["authorization", "proxy-authorization", "x-api-key", "api-key", "x-auth-token"]);

export function redactValue(name: string, value: string): string {
  const n = name.toLowerCase();
  if (SECRET_HEADERS.has(n)) {
    const scheme = /^(\w+)\s+\S/.exec(value)?.[1];
    return scheme ? `${scheme} …(redacted)` : "…(redacted)";
  }
  if (n === "cookie") return value.split(";").map((c) => `${c.split("=")[0].trim()}=…`).join("; ");
  if (n === "set-cookie") {
    const [pair, ...attrs] = value.split(";");
    return [`${pair.split("=")[0].trim()}=…(redacted)`, ...attrs.map((a) => a.trim())].join("; ");
  }
  return value;
}

function cookieFindings(values: string[]): Finding[] {
  const findings: Finding[] = [];
  for (const value of values) {
    const [pair, ...attrParts] = value.split(";");
    const name = pair.split("=")[0].trim() || "(unnamed)";
    const attrs = attrParts.map((a) => a.trim().toLowerCase());
    const sameSite = attrs.find((a) => a.startsWith("samesite="))?.split("=")[1];
    const secure = attrs.includes("secure");
    const missing: string[] = [];
    if (!secure) missing.push("Secure");
    if (!attrs.includes("httponly")) missing.push("HttpOnly");
    if (sameSite === "none" && !secure) {
      findings.push({ level: "Problem", text: `${name}: SameSite=None requires Secure; browsers reject this cookie.` });
    } else if (missing.length) {
      findings.push({ level: "Warning", text: `${name}: missing ${missing.join(" and ")}. Session cookies should be Secure and HttpOnly.` });
    } else {
      findings.push({ level: "OK", text: `${name}: Secure and HttpOnly${sameSite ? `, SameSite=${sameSite}` : ""}.` });
    }
    if (!sameSite) findings.push({ level: "Info", text: `${name}: no SameSite attribute; browsers treat it as Lax.` });
  }
  return findings;
}

function responseFindings(headers: Header[]): Record<string, Finding[]> {
  const get = (name: string) => headers.filter((h) => h.name.toLowerCase() === name).map((h) => h.value);
  const first = (name: string) => get(name)[0];
  const security: Finding[] = [];
  const caching: Finding[] = [];
  const cors: Finding[] = [];
  const disclosure: Finding[] = [];
  const content: Finding[] = [];

  const hsts = first("strict-transport-security");
  if (!hsts) security.push({ level: "Warning", text: "Strict-Transport-Security is missing. Add max-age=31536000; includeSubDomains for HTTPS sites." });
  else {
    const maxAge = Number(/max-age=(\d+)/i.exec(hsts)?.[1] ?? 0);
    security.push(
      maxAge < 15_552_000
        ? { level: "Warning", text: `Strict-Transport-Security max-age is ${maxAge} seconds; use at least 180 days (15552000).` }
        : { level: "OK", text: `Strict-Transport-Security: ${hsts}` },
    );
  }

  const csp = first("content-security-policy");
  if (!csp) security.push({ level: "Warning", text: "Content-Security-Policy is missing. It is the main defense against XSS." });
  else if (/'unsafe-inline'|'unsafe-eval'/.test(csp)) {
    security.push({ level: "Warning", text: "Content-Security-Policy allows 'unsafe-inline' or 'unsafe-eval', which weakens XSS protection." });
  } else security.push({ level: "OK", text: "Content-Security-Policy is set." });

  const nosniff = first("x-content-type-options");
  security.push(
    nosniff?.toLowerCase() === "nosniff"
      ? { level: "OK", text: "X-Content-Type-Options: nosniff" }
      : { level: "Warning", text: "X-Content-Type-Options: nosniff is missing, so browsers may guess content types." },
  );

  const frameOptions = first("x-frame-options");
  if (frameOptions || /frame-ancestors/i.test(csp ?? "")) security.push({ level: "OK", text: "Framing is restricted (X-Frame-Options or CSP frame-ancestors)." });
  else security.push({ level: "Warning", text: "No X-Frame-Options or CSP frame-ancestors, so the page can be framed (clickjacking)." });

  if (!first("referrer-policy")) security.push({ level: "Info", text: "Referrer-Policy is not set; browsers default to strict-origin-when-cross-origin." });
  const xss = first("x-xss-protection");
  if (xss && xss.trim() !== "0") security.push({ level: "Info", text: "X-XSS-Protection is deprecated; set it to 0 or remove it and rely on CSP." });

  const cacheControl = first("cache-control");
  const cookies = get("set-cookie");
  if (!cacheControl) caching.push({ level: "Info", text: "No Cache-Control header; caches will apply heuristics." });
  else {
    caching.push({ level: "OK", text: `Cache-Control: ${cacheControl}` });
    if (cookies.length && /\b(public|s-maxage)\b/i.test(cacheControl)) {
      caching.push({ level: "Problem", text: "A response that sets cookies is marked cacheable by shared caches; another user could receive it." });
    }
    if (/no-cache/i.test(cacheControl) && !/no-store/i.test(cacheControl)) {
      caching.push({ level: "Info", text: "no-cache still allows storing, with revalidation. Use no-store for sensitive data." });
    }
  }
  if (first("etag") || first("last-modified")) caching.push({ level: "OK", text: "Validators present (ETag or Last-Modified) for conditional requests." });

  const acao = first("access-control-allow-origin");
  const acac = first("access-control-allow-credentials");
  if (acao) {
    if (acao.trim() === "*" && acac?.toLowerCase() === "true") {
      cors.push({ level: "Problem", text: "Access-Control-Allow-Origin: * cannot be combined with Allow-Credentials: true; browsers block it." });
    } else if (acao.trim() === "*") {
      cors.push({ level: "Info", text: "Any origin may read this response. Fine for public data, not for user data." });
    } else {
      cors.push({ level: "OK", text: `Allowed origin: ${acao}` });
      if (!get("vary").some((v) => /origin/i.test(v))) {
        cors.push({ level: "Warning", text: "Add Vary: Origin so caches do not serve one origin's CORS response to another." });
      }
    }
  }

  const server = first("server");
  if (server && /\d/.test(server)) disclosure.push({ level: "Warning", text: `Server header reveals a version (${server}). Hide versions to reduce fingerprinting.` });
  for (const name of ["x-powered-by", "x-aspnet-version", "x-aspnetmvc-version"]) {
    const v = first(name);
    if (v) disclosure.push({ level: "Warning", text: `${name} reveals the technology stack (${v}); remove it.` });
  }

  const contentType = first("content-type");
  if (contentType && /^text\//i.test(contentType) && !/charset=/i.test(contentType)) {
    content.push({ level: "Info", text: `${contentType} has no charset; add charset=utf-8.` });
  }
  if (first("content-length") && first("transfer-encoding")) {
    content.push({ level: "Problem", text: "Both Content-Length and Transfer-Encoding are present; this can enable request smuggling." });
  }

  return {
    "Security headers": security,
    Cookies: cookieFindings(cookies),
    Caching: caching,
    CORS: cors,
    "Information disclosure": disclosure,
    Content: content,
  };
}

function requestFindings(headers: Header[]): Record<string, Finding[]> {
  const names = new Set(headers.map((h) => h.name.toLowerCase()));
  const findings: Finding[] = [];
  if (names.has("authorization") || names.has("cookie")) {
    findings.push({ level: "Warning", text: "These headers contain credentials. Rotate them if they were shared outside your team." });
  }
  if (names.has("traceparent")) findings.push({ level: "OK", text: "W3C traceparent is present for distributed tracing." });
  else if (!names.has("x-request-id") && !names.has("x-correlation-id")) {
    findings.push({ level: "Info", text: "No traceparent or correlation ID header; add one to follow the request across services." });
  }
  return { Request: findings };
}

export function analyzeHeaders(input: string, { redact }: HeaderOptions): ToolResult {
  const { start, headers, invalid } = parseHeaders(input);
  if (headers.length === 0) {
    return { ok: false, error: "No headers were found. Paste lines like Content-Type: application/json, optionally starting with HTTP/1.1 200 OK." };
  }

  const isRequest =
    start?.kind === "request" ||
    (!start && headers.some((h) => /^(host|user-agent|accept|authorization|cookie)$/i.test(h.name)) && !headers.some((h) => /^(server|set-cookie)$/i.test(h.name)));
  const lines: string[] = [];
  if (start?.kind === "status") lines.push(`Response: ${start.code} ${start.reason}`.trim());
  if (start?.kind === "request") lines.push(`Request: ${start.method} ${start.target}`);
  lines.push(`Headers (${headers.length})`);
  for (const h of headers) lines.push(`  ${h.name}: ${redact ? redactValue(h.name, h.value) : h.value}`);

  const groups = isRequest ? requestFindings(headers) : responseFindings(headers);
  let problems = 0;
  let warnings = 0;
  for (const [title, findings] of Object.entries(groups)) {
    if (!findings.length) continue;
    lines.push("", title);
    for (const f of findings) {
      lines.push(`  [${f.level}] ${f.text}`);
      if (f.level === "Problem") problems++;
      if (f.level === "Warning") warnings++;
    }
  }
  if (invalid.length) lines.push("", `Skipped ${plural(invalid.length, "line")} that are not headers: ${invalid.join(", ")}.`);

  return {
    ok: true,
    output: lines.join("\n"),
    message: `Analyzed ${plural(headers.length, "header")} as a ${isRequest ? "request" : "response"}: ${plural(problems, "problem")}, ${plural(warnings, "warning")}.${redact ? " Secret values are redacted." : ""}`,
  };
}
