import { bytesToBase64, utf8Encode } from "@/lib/base64";
import { parseJson } from "../json/json";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];
export type BodyType = "none" | "json" | "form" | "raw";
export type AuthType = "none" | "basic" | "bearer";
export type OutputFormat = "bash" | "powershell" | "cmd" | "java" | "restclient";

export type CurlForm = {
  method: HttpMethod;
  url: string;
  headers: string;
  bodyType: BodyType;
  body: string;
  auth: AuthType;
  username: string;
  password: string;
  token: string;
  followRedirects: boolean;
  includeHeaders: boolean;
  insecure: boolean;
  compressed: boolean;
};

export type BuiltRequest = {
  method: HttpMethod;
  url: string;
  headers: [string, string][];
  body?: { kind: "text"; text: string } | { kind: "form"; pairs: [string, string][] };
  basic?: { user: string; pass: string };
  followRedirects: boolean;
  includeHeaders: boolean;
  insecure: boolean;
  compressed: boolean;
};

export type BuildResult = { ok: true; request: BuiltRequest; warnings: string[] } | { ok: false; error: string };

const HEADER_LINE = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+)\s*:\s*(.*)$/;

export function buildRequest(form: CurlForm): BuildResult {
  const warnings: string[] = [];
  let url: URL;
  try {
    url = new URL(form.url.trim());
  } catch {
    return { ok: false, error: "Enter a full URL, including https://." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, error: "Only http:// and https:// URLs are supported." };
  }

  const headers: [string, string][] = [];
  const lines = form.headers.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const m = HEADER_LINE.exec(line);
    if (!m) return { ok: false, error: `Header line ${i + 1} must look like Name: value.` };
    headers.push([m[1], m[2].trim()]);
  }
  const has = (name: string) => headers.some(([n]) => n.toLowerCase() === name.toLowerCase());

  if (form.auth === "bearer") {
    if (!form.token.trim()) return { ok: false, error: "Enter the bearer token." };
    if (has("Authorization")) return { ok: false, error: "Remove the Authorization header, or set authentication to None." };
    headers.push(["Authorization", `Bearer ${form.token.trim()}`]);
  }
  let basic: BuiltRequest["basic"];
  if (form.auth === "basic") {
    if (!form.username) return { ok: false, error: "Enter the username for Basic authentication." };
    basic = { user: form.username, pass: form.password };
  }

  let body: BuiltRequest["body"];
  if (form.bodyType === "json") {
    const parsed = parseJson(form.body);
    if (!parsed.ok) return { ok: false, error: `The JSON body is invalid. ${parsed.error}` };
    if (!has("Content-Type")) headers.push(["Content-Type", "application/json"]);
    body = { kind: "text", text: form.body.trim() };
  } else if (form.bodyType === "form") {
    const pairs: [string, string][] = [];
    for (const [i, line] of form.body.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const eq = line.indexOf("=");
      if (eq < 1) return { ok: false, error: `Form line ${i + 1} must look like key=value.` };
      pairs.push([line.slice(0, eq).trim(), line.slice(eq + 1)]);
    }
    body = { kind: "form", pairs };
  } else if (form.bodyType === "raw") {
    body = { kind: "text", text: form.body };
  }

  if (body && (form.method === "GET" || form.method === "HEAD")) {
    warnings.push(`Many servers and proxies ignore a body on ${form.method}.`);
  }
  if (form.insecure) warnings.push("-k disables TLS certificate checks. Use it only against local test servers.");
  if (form.auth !== "none" || headers.some(([n]) => /^(authorization|x-api-key|cookie)$/i.test(n))) {
    warnings.push("The command contains credentials. Avoid sharing it, and prefer environment variables for real secrets.");
  }

  return {
    ok: true,
    request: {
      method: form.method,
      url: url.toString(),
      headers,
      body,
      basic,
      followRedirects: form.followRedirects,
      includeHeaders: form.includeHeaders,
      insecure: form.insecure,
      compressed: form.compressed,
    },
    warnings,
  };
}

type Quote = (s: string) => string;

const quoteBash: Quote = (s) => `'${s.replace(/'/g, `'\\''`)}'`;
const quotePowerShell: Quote = (s) => `'${s.replace(/'/g, "''")}'`;
const quoteCmd: Quote = (s) => `"${s.replace(/"/g, '\\"')}"`;

function curlArgs(r: BuiltRequest, q: Quote): string[] {
  const args: string[] = [];
  const implicit = r.body ? "POST" : "GET";
  if (r.method === "HEAD") args.push("-I"); // -X HEAD waits for a body that never comes
  else if (r.method !== implicit) args.push(`-X ${r.method}`);
  if (r.followRedirects) args.push("-L");
  if (r.includeHeaders && r.method !== "HEAD") args.push("-i");
  if (r.insecure) args.push("-k");
  if (r.compressed) args.push("--compressed");
  args.push(q(r.url));
  for (const [n, v] of r.headers) args.push(`-H ${q(`${n}: ${v}`)}`);
  if (r.basic) args.push(`-u ${q(`${r.basic.user}:${r.basic.pass}`)}`);
  if (r.body?.kind === "text") args.push(`--data-raw ${q(r.body.text)}`);
  if (r.body?.kind === "form") for (const [k, v] of r.body.pairs) args.push(`--data-urlencode ${q(`${k}=${v}`)}`);
  return args;
}

const javaString = (s: string) =>
  `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t")}"`;

const formBody = (pairs: [string, string][]) =>
  pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");

/** Headers Java's HttpClient refuses to set; it manages them itself. */
const RESTRICTED = new Set(["connection", "content-length", "expect", "host", "upgrade"]);

function renderJava(r: BuiltRequest): string {
  const lines = ["HttpClient client = HttpClient.newBuilder()"];
  if (r.followRedirects) lines.push("        .followRedirects(HttpClient.Redirect.NORMAL)");
  lines.push("        .build();", "", "HttpRequest request = HttpRequest.newBuilder()", `        .uri(URI.create(${javaString(r.url)}))`);
  for (const [n, v] of r.headers) {
    if (RESTRICTED.has(n.toLowerCase())) lines.push(`        // ${n} is managed by HttpClient and cannot be set`);
    else lines.push(`        .header(${javaString(n)}, ${javaString(v)})`);
  }
  if (r.basic) {
    const encoded = bytesToBase64(utf8Encode(`${r.basic.user}:${r.basic.pass}`));
    lines.push(`        .header("Authorization", "Basic ${encoded}")`);
  }
  const text = r.body?.kind === "text" ? r.body.text : r.body?.kind === "form" ? formBody(r.body.pairs) : null;
  if (r.body?.kind === "form" && !r.headers.some(([n]) => n.toLowerCase() === "content-type")) {
    lines.push('        .header("Content-Type", "application/x-www-form-urlencoded")');
  }
  const publisher = text === null ? "HttpRequest.BodyPublishers.noBody()" : `HttpRequest.BodyPublishers.ofString(${javaString(text)})`;
  lines.push(`        .method(${javaString(r.method)}, ${publisher})`, "        .build();", "");
  lines.push("HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());");
  if (r.insecure) lines.push("// Certificate checks stay on: trusting all certificates is deliberately not generated.");
  if (r.compressed) lines.push("// HttpClient does not decompress gzip automatically; handle Content-Encoding yourself if needed.");
  return lines.join("\n");
}

function renderRestClient(r: BuiltRequest): string {
  const lines = [
    "ResponseEntity<String> response = RestClient.create()",
    `        .method(HttpMethod.${r.method})`,
    `        .uri(${javaString(r.url)})`,
  ];
  for (const [n, v] of r.headers) lines.push(`        .header(${javaString(n)}, ${javaString(v)})`);
  if (r.basic) lines.push(`        .headers(h -> h.setBasicAuth(${javaString(r.basic.user)}, ${javaString(r.basic.pass)}))`);
  if (r.body?.kind === "text") lines.push(`        .body(${javaString(r.body.text)})`);
  if (r.body?.kind === "form") {
    lines.push("        .contentType(MediaType.APPLICATION_FORM_URLENCODED)", `        .body(${javaString(formBody(r.body.pairs))})`);
  }
  lines.push("        .retrieve()", "        .toEntity(String.class);");
  if (!r.followRedirects) lines.push("// Redirect handling depends on the underlying HTTP client (JDK HttpClient by default in Spring Boot).");
  return lines.join("\n");
}

export function render(r: BuiltRequest, format: OutputFormat): { code: string; notes: string[] } {
  switch (format) {
    case "bash":
      return { code: `curl ${curlArgs(r, quoteBash).join(" \\\n  ")}`, notes: [] };
    case "powershell":
      return {
        code: `curl.exe ${curlArgs(r, quotePowerShell).join(" `\n  ")}`,
        notes: [
          "Uses curl.exe because curl is an alias for Invoke-WebRequest in Windows PowerShell.",
          "Needs PowerShell 7.3+ to pass double quotes in JSON correctly; on 5.1, save the body to a file and use --data-binary @body.json.",
        ],
      };
    case "cmd":
      return {
        code: `curl ${curlArgs(r, quoteCmd).join(" ^\n  ")}`,
        notes: ["In a .bat file, write % as %%."],
      };
    case "java":
      return { code: renderJava(r), notes: ["Java 11+. Imports: java.net.URI, java.net.http.*."] };
    case "restclient":
      return { code: renderRestClient(r), notes: ["Spring Framework 6.1+ (Spring Boot 3.2+)."] };
  }
}

export const DEFAULT_CURL_FORM: CurlForm = {
  method: "GET",
  url: "",
  headers: "Accept: application/json",
  bodyType: "none",
  body: "",
  auth: "none",
  username: "",
  password: "",
  token: "",
  followRedirects: true,
  includeHeaders: false,
  insecure: false,
  compressed: false,
};
