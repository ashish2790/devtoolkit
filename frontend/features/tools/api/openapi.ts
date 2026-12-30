import { parseDocument } from "yaml";
import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";
import { parseJson } from "../json/json";

export type OpenApiOptions = { detail: "summary" | "full" };

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"] as const;
const MAX_ALIAS_COUNT = 100;
const MAX_REF_HOPS = 20;

export type Endpoint = {
  method: string;
  path: string;
  operationId?: string;
  summary?: string;
  tags: string[];
  deprecated: boolean;
  parameters: string[];
  requestBody?: string;
  responses: string[];
  security?: string;
};

export type ApiSummary = {
  title: string;
  version: string;
  spec: string;
  description?: string;
  servers: string[];
  securitySchemes: string[];
  endpoints: Endpoint[];
  externalRefs: string[];
};

export function parseSpecText(input: string): { ok: true; value: unknown } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: "Paste an OpenAPI or Swagger document in JSON or YAML." };
  if (trimmed.startsWith("{")) return parseJson(trimmed);
  try {
    // The core schema builds plain data only; custom tags never execute code.
    const doc = parseDocument(trimmed);
    if (doc.errors.length) return { ok: false, error: `Invalid YAML: ${doc.errors[0].message.split("\n")[0]}` };
    return { ok: true, value: doc.toJS({ maxAliasCount: MAX_ALIAS_COUNT }) as unknown };
  } catch (e) {
    if (e instanceof RangeError) return { ok: false, error: "The document is nested too deeply to process." };
    return { ok: false, error: `Invalid YAML: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}` };
  }
}

/** Resolves a JSON pointer such as #/components/schemas/User inside the same document. */
function resolvePointer(root: Obj, ref: string): unknown {
  let current: unknown = root;
  for (const raw of ref.slice(2).split("/")) {
    const key = decodeURIComponent(raw).replace(/~1/g, "/").replace(/~0/g, "~");
    if (!isObj(current) && !Array.isArray(current)) return undefined;
    current = (current as Obj)[key];
  }
  return current;
}

class Resolver {
  readonly external = new Set<string>();
  constructor(private readonly root: Obj) {}

  /** Follows local $refs; external ones are recorded and never fetched. */
  deref(value: unknown): unknown {
    let current = value;
    for (let i = 0; i < MAX_REF_HOPS && isObj(current) && typeof current.$ref === "string"; i++) {
      const ref = current.$ref;
      if (!ref.startsWith("#/")) {
        this.external.add(ref);
        return current;
      }
      const next = resolvePointer(this.root, ref);
      if (next === undefined) return current;
      current = next;
    }
    return current;
  }

  schema(schema: unknown, depth = 0): string {
    if (!isObj(schema)) return "any";
    if (typeof schema.$ref === "string") {
      if (!schema.$ref.startsWith("#/")) this.external.add(schema.$ref);
      const name = schema.$ref.split("/").pop() ?? schema.$ref;
      return decodeURIComponent(name).replace(/~1/g, "/").replace(/~0/g, "~");
    }
    if (depth > 4) return "…";
    for (const [key, sep] of [["oneOf", " | "], ["anyOf", " | "], ["allOf", " & "]] as const) {
      const parts = schema[key];
      if (Array.isArray(parts) && parts.length) return parts.map((p) => this.schema(p, depth + 1)).join(sep);
    }
    const type = Array.isArray(schema.type) ? schema.type.join(" | ") : str(schema.type);
    if (type === "array") return `${this.schema(schema.items, depth + 1)}[]`;
    if (Array.isArray(schema.enum) && schema.enum.length) {
      const values = schema.enum.slice(0, 5).map((v) => JSON.stringify(v));
      return `enum(${values.join(", ")}${schema.enum.length > 5 ? ", …" : ""})`;
    }
    const format = str(schema.format);
    if (type) return format ? `${type}(${format})` : type;
    if (isObj(schema.properties)) return "object";
    return "any";
  }
}

function describeSecurity(name: string, raw: unknown, r: Resolver): string {
  const s = r.deref(raw);
  if (!isObj(s)) return name;
  const type = str(s.type) ?? "unknown";
  if (type === "http") return `${name} (HTTP ${str(s.scheme) ?? ""})`.replace(" )", ")");
  if (type === "apiKey") return `${name} (API key in ${str(s.in) ?? "?"} ${str(s.name) ?? ""})`.replace(" )", ")");
  if (type === "basic") return `${name} (HTTP basic)`;
  return `${name} (${type})`;
}

function requirementNames(req: unknown): string | undefined {
  if (!Array.isArray(req)) return undefined;
  if (req.length === 0) return "none";
  const names = req.flatMap((r) => (isObj(r) ? Object.keys(r) : []));
  return names.length ? [...new Set(names)].join(" or ") : "none";
}

function parameterLine(raw: unknown, r: Resolver, swagger2: boolean): { line?: string; body?: string; key?: string } {
  const p = r.deref(raw);
  if (!isObj(p)) return {};
  const name = str(p.name) ?? "?";
  const location = str(p.in) ?? "?";
  if (swagger2 && location === "body") {
    return { body: `${r.schema(p.schema)}${p.required === true ? " (required)" : ""}` };
  }
  const type = swagger2 && !p.schema ? r.schema(p) : r.schema(p.schema);
  const required = p.required === true || location === "path";
  return {
    key: `${location}:${name}`,
    line: `${name} (${location}${required ? ", required" : ""}): ${type}${p.deprecated === true ? " [deprecated]" : ""}`,
  };
}

function bodyLine(raw: unknown, r: Resolver): string | undefined {
  const body = r.deref(raw);
  if (!isObj(body)) return undefined;
  const content = isObj(body.content) ? body.content : {};
  const types = Object.entries(content).map(([mediaType, media]) => `${mediaType} → ${r.schema(isObj(media) ? media.schema : undefined)}`);
  if (!types.length) return undefined;
  return `${types.join("; ")}${body.required === true ? " (required)" : ""}`;
}

function responseLines(raw: unknown, r: Resolver, swagger2: boolean): string[] {
  if (!isObj(raw)) return [];
  return Object.entries(raw).map(([code, value]) => {
    const response = r.deref(value);
    if (!isObj(response)) return code;
    let schema: string | undefined;
    if (swagger2 && response.schema) schema = r.schema(response.schema);
    else if (isObj(response.content)) {
      const first = Object.values(response.content)[0];
      if (isObj(first) && first.schema) schema = r.schema(first.schema);
    }
    return schema ? `${code} ${schema}` : `${code}${str(response.description) ? ` ${str(response.description)}` : ""}`;
  });
}

export function summarizeSpec(doc: unknown): { ok: true; summary: ApiSummary } | { ok: false; error: string } {
  if (!isObj(doc)) return { ok: false, error: "The document must be an object with an openapi or swagger field." };
  const openapi = str(doc.openapi) ?? (typeof doc.openapi === "number" ? String(doc.openapi) : undefined);
  const swagger = str(doc.swagger) ?? (typeof doc.swagger === "number" ? String(doc.swagger) : undefined);
  if (!openapi && !swagger) return { ok: false, error: "This is not an OpenAPI document: it has no openapi or swagger field." };
  const swagger2 = !openapi;

  const r = new Resolver(doc);
  const info = isObj(doc.info) ? doc.info : {};

  const servers: string[] = [];
  if (swagger2) {
    const host = str(doc.host);
    const base = str(doc.basePath) ?? "";
    const schemes = Array.isArray(doc.schemes) && doc.schemes.length ? doc.schemes.filter((s) => typeof s === "string") : ["https"];
    if (host) for (const scheme of schemes) servers.push(`${scheme}://${host}${base}`);
    else if (base) servers.push(base);
  } else if (Array.isArray(doc.servers)) {
    for (const s of doc.servers) {
      const url = isObj(s) ? str(s.url) : undefined;
      if (url) servers.push(url);
    }
  }

  const schemesRaw = swagger2 ? doc.securityDefinitions : isObj(doc.components) ? doc.components.securitySchemes : undefined;
  const securitySchemes = isObj(schemesRaw) ? Object.entries(schemesRaw).map(([name, s]) => describeSecurity(name, s, r)) : [];
  const globalSecurity = requirementNames(doc.security);

  const endpoints: Endpoint[] = [];
  const paths = isObj(doc.paths) ? doc.paths : {};
  for (const [path, rawItem] of Object.entries(paths)) {
    const item = r.deref(rawItem);
    if (!isObj(item)) continue;
    const shared = Array.isArray(item.parameters) ? item.parameters : [];
    for (const method of METHODS) {
      const op = item[method];
      if (!isObj(op)) continue;

      const params = new Map<string, string>();
      let requestBody: string | undefined;
      for (const raw of [...shared, ...(Array.isArray(op.parameters) ? op.parameters : [])]) {
        const p = parameterLine(raw, r, swagger2);
        if (p.body) requestBody = p.body;
        if (p.key && p.line) params.set(p.key, p.line); // operation-level parameters override path-level ones
      }
      if (!swagger2) requestBody = bodyLine(op.requestBody, r);

      endpoints.push({
        method: method.toUpperCase(),
        path,
        operationId: str(op.operationId),
        summary: str(op.summary) ?? str(op.description)?.split("\n")[0],
        tags: Array.isArray(op.tags) ? op.tags.filter((t): t is string => typeof t === "string") : [],
        deprecated: op.deprecated === true,
        parameters: [...params.values()],
        requestBody,
        responses: responseLines(op.responses, r, swagger2),
        security: requirementNames(op.security) ?? globalSecurity,
      });
    }
  }

  return {
    ok: true,
    summary: {
      title: str(info.title) ?? "Untitled API",
      version: str(info.version) ?? (typeof info.version === "number" ? String(info.version) : "?"),
      spec: openapi ? `OpenAPI ${openapi}` : `Swagger ${swagger}`,
      description: str(info.description)?.split("\n")[0],
      servers,
      securitySchemes,
      endpoints,
      externalRefs: [...r.external].sort(),
    },
  };
}

export function viewOpenApi(input: string, { detail }: OpenApiOptions): ToolResult {
  const parsed = parseSpecText(input);
  if (!parsed.ok) return parsed;
  const result = summarizeSpec(parsed.value);
  if (!result.ok) return result;
  const s = result.summary;

  const lines = [`${s.title} ${s.version} (${s.spec})`];
  if (s.description) lines.push(s.description);
  if (s.servers.length) lines.push(`Servers: ${s.servers.join(", ")}`);
  if (s.securitySchemes.length) lines.push(`Security schemes: ${s.securitySchemes.join(", ")}`);
  lines.push("", `Endpoints (${s.endpoints.length})`);

  const groups = new Map<string, Endpoint[]>();
  for (const e of s.endpoints) {
    const tag = e.tags[0] ?? "Untagged";
    groups.set(tag, [...(groups.get(tag) ?? []), e]);
  }
  const width = Math.max(0, ...s.endpoints.map((e) => e.path.length));
  for (const [tag, endpoints] of groups) {
    if (groups.size > 1 || tag !== "Untagged") lines.push("", tag);
    for (const e of endpoints) {
      const extras = [e.summary, e.operationId && `(${e.operationId})`, e.deprecated && "[deprecated]"].filter(Boolean).join("  ");
      lines.push(`  ${e.method.padEnd(7)} ${e.path.padEnd(width)}  ${extras}`.trimEnd());
      if (detail === "full") {
        if (e.parameters.length) lines.push(`      Parameters: ${e.parameters.join("; ")}`);
        if (e.requestBody) lines.push(`      Request body: ${e.requestBody}`);
        if (e.responses.length) lines.push(`      Responses: ${e.responses.join(", ")}`);
        if (e.security) lines.push(`      Security: ${e.security}`);
      }
    }
  }
  if (!s.endpoints.length) lines.push("  The document has no paths.");
  if (s.externalRefs.length) {
    lines.push("", `External references (not fetched): ${s.externalRefs.join(", ")}`);
  }

  const deprecated = s.endpoints.filter((e) => e.deprecated).length;
  return {
    ok: true,
    output: lines.join("\n"),
    message: `Found ${plural(s.endpoints.length, "endpoint")}${deprecated ? `, ${deprecated} deprecated` : ""}.${
      s.externalRefs.length ? " External references were listed but not fetched." : ""
    }`,
  };
}
