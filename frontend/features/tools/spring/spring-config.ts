import { parseAllDocuments, stringify } from "yaml";
import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";

export type SpringConfigOptions = {
  direction: "properties-to-yaml" | "yaml-to-properties";
  /** .properties files are traditionally ISO-8859-1; \uXXXX escapes are always safe. */
  escapeUnicode: boolean;
};

/** Spring reads YAML with SnakeYAML (YAML 1.1), where on/off/yes/no are booleans. */
const YAML_VERSION = "1.1" as const;
const MAX_ALIAS_COUNT = 100;
/** Spring Boot 2.4+ multi-document separator for .properties files. */
const PROPERTIES_DOCUMENT_SEPARATOR = /^#---\s*$/m;

type Entry = { key: string; value: string; line: number };
type Segment = string | number;
/** Plain objects, not Map: the YAML 1.1 schema would write a Map as an !!omap sequence. */
type Tree = { [key: string]: Node };
type Node = Tree | Node[] | string | number | boolean;

function setKey(tree: Tree, key: string, value: Node) {
  // defineProperty keeps keys like "__proto__" as ordinary data.
  Object.defineProperty(tree, key, { value, enumerable: true, writable: true, configurable: true });
}
const hasKey = (tree: Tree, key: string) => Object.prototype.hasOwnProperty.call(tree, key);

function unescapeProperties(s: string): string {
  return s.replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, e: string) => {
    if (e.length === 5 && e[0] === "u") return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: "\n", t: "\t", r: "\r", f: "\f" } as Record<string, string>)[e] ?? e;
  });
}

const endsWithContinuation = (line: string) => (/(\\+)$/.exec(line)?.[1].length ?? 0) % 2 === 1;

/** Parses java.util.Properties syntax: =, : or whitespace separators, \ continuations and escapes. */
export function parseProperties(text: string): Entry[] {
  const lines = text.split(/\r?\n/);
  const entries: Entry[] = [];
  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    let logical = lines[i].replace(/^\s+/, "");
    if (!logical || logical.startsWith("#") || logical.startsWith("!")) continue;
    while (endsWithContinuation(logical) && i + 1 < lines.length) {
      logical = logical.slice(0, -1) + lines[++i].replace(/^\s+/, "");
    }

    let k = 0;
    let rawKey = "";
    while (k < logical.length) {
      const c = logical[k];
      if (c === "\\") {
        rawKey += logical.slice(k, k + 2);
        k += 2;
        continue;
      }
      if (c === "=" || c === ":" || /\s/.test(c)) break;
      rawKey += c;
      k++;
    }
    let rest = logical.slice(k).replace(/^[ \t\f]*/, "");
    if (rest[0] === "=" || rest[0] === ":") rest = rest.slice(1).replace(/^[ \t\f]*/, "");
    entries.push({ key: unescapeProperties(rawKey), value: unescapeProperties(rest), line: lineNo });
  }
  return entries;
}

/** "a.b[0].c" → ["a", "b", 0, "c"]; "map[key.with.dots]" keeps the bracketed key whole. */
export function keySegments(key: string): Segment[] {
  const segments: Segment[] = [];
  let current = "";
  for (let i = 0; i < key.length; i++) {
    const c = key[i];
    if (c === ".") {
      if (current) segments.push(current);
      current = "";
    } else if (c === "[") {
      if (current) segments.push(current);
      current = "";
      const end = key.indexOf("]", i);
      const inner = end === -1 ? key.slice(i + 1) : key.slice(i + 1, end);
      segments.push(/^\d+$/.test(inner) ? Number(inner) : `[${inner}]`);
      i = end === -1 ? key.length : end;
    } else {
      current += c;
    }
  }
  if (current) segments.push(current);
  return segments;
}

function typedValue(value: string): string | number | boolean {
  if (value === "true" || value === "false") return value === "true";
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(value) && Number.isSafeInteger(Math.trunc(Number(value)))) return Number(value);
  return value;
}

const isTree = (n: Node | undefined): n is Tree => n !== null && typeof n === "object" && !Array.isArray(n);

function buildTree(entries: Entry[]): { tree: Tree; duplicates: number } | { error: string } {
  const tree: Tree = {};
  const owners = new Map<string, Entry>();
  const seen = new Set<string>();
  let duplicates = 0;

  for (const entry of entries) {
    if (seen.has(entry.key)) duplicates++;
    seen.add(entry.key);
    const segments = keySegments(entry.key);
    if (segments.length === 0) return { error: `Line ${entry.line} has an empty key.` };

    let container: Tree | Node[] = tree;
    let path = "";
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const last = i === segments.length - 1;
      path += typeof seg === "number" ? `[${seg}]` : path ? `.${seg}` : seg;

      const get = (): Node | undefined =>
        isTree(container)
          ? hasKey(container, String(seg))
            ? container[String(seg)]
            : undefined
          : (container as Node[])[seg as number];
      const set = (value: Node) => {
        if (isTree(container)) setKey(container, String(seg), value);
        else (container as Node[])[seg as number] = value;
      };

      if (typeof seg === "number" && isTree(container)) {
        return { error: `"${path}" (line ${entry.line}) uses a list index on a key that is a map elsewhere.` };
      }
      if (typeof seg !== "number" && Array.isArray(container)) {
        return { error: `"${path}" (line ${entry.line}) uses a map key on a key that is a list elsewhere.` };
      }

      const existing = get();
      if (last) {
        if (existing !== undefined && typeof existing === "object") {
          return { error: `"${entry.key}" (line ${entry.line}) is a value, but other keys use it as a parent. YAML cannot represent both.` };
        }
        set(typedValue(entry.value));
        owners.set(path, entry);
      } else {
        if (existing !== undefined && typeof existing !== "object") {
          const owner = owners.get(path);
          return {
            error: `"${path}"${owner ? ` (line ${owner.line})` : ""} is a value, but "${entry.key}" (line ${entry.line}) uses it as a parent. YAML cannot represent both.`,
          };
        }
        if (existing === undefined) {
          const child: Node = typeof segments[i + 1] === "number" ? [] : {};
          set(child);
        }
        container = get() as Tree | Node[];
      }
    }
  }

  // Spring binds lists by index; a gap means a missing item.
  const checkGaps = (node: Node, path: string): string | null => {
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (node[i] === undefined) return `"${path}" has item [${node.length - 1}] but no item [${i}].`;
        const inner = checkGaps(node[i], `${path}[${i}]`);
        if (inner) return inner;
      }
    } else if (isTree(node)) {
      for (const [k, v] of Object.entries(node)) {
        const inner = checkGaps(v, path ? `${path}.${k}` : k);
        if (inner) return inner;
      }
    }
    return null;
  };
  const gap = checkGaps(tree, "");
  if (gap) return { error: gap };
  return { tree, duplicates };
}

function propertiesToYaml(input: string): ToolResult {
  const documents = input.split(PROPERTIES_DOCUMENT_SEPARATOR);
  const outputs: string[] = [];
  let count = 0;
  let duplicates = 0;

  for (const doc of documents) {
    const entries = parseProperties(doc);
    const built = buildTree(entries);
    if ("error" in built) return { ok: false, error: built.error };
    count += entries.length;
    duplicates += built.duplicates;
    outputs.push(entries.length ? stringify(built.tree, { version: YAML_VERSION, lineWidth: 0 }) : "{}\n");
  }
  if (count === 0) return { ok: false, error: "No properties were found. Use key=value lines, such as server.port=8080." };

  let message = `Converted ${plural(count, "property", "properties")}`;
  message += documents.length > 1 ? ` in ${documents.length} documents.` : ".";
  if (duplicates) message += ` ${plural(duplicates, "key")} appeared more than once; the last value wins, as in Spring.`;
  message += " Comments are not carried over.";
  return { ok: true, output: outputs.join("---\n").trimEnd(), message };
}

function escapeKey(key: string): string {
  return key.replace(/[\\ =:#!]/g, (c) => `\\${c}`);
}

function escapeValue(value: string, escapeUnicode: boolean): string {
  let out = value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\t/g, "\\t")
    .replace(/^ /, "\\ ");
  if (escapeUnicode) {
    out = out.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
  }
  return out;
}

function flatten(node: unknown, prefix: string, out: [string, string][]) {
  if (node instanceof Map) {
    // YAML 1.1 !!omap / !!set values come back as Map or Set.
    const obj: Record<string, unknown> = {};
    for (const [k, v] of node) Object.defineProperty(obj, String(k), { value: v, enumerable: true });
    node = obj;
  } else if (node instanceof Set) {
    node = [...node];
  }
  if (Array.isArray(node)) {
    if (node.length === 0) out.push([prefix, ""]);
    node.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
    return;
  }
  if (node !== null && typeof node === "object") {
    const keys = Object.keys(node);
    if (keys.length === 0 && prefix) out.push([prefix, ""]);
    for (const k of keys) {
      const path = !prefix ? k : k.startsWith("[") ? `${prefix}${k}` : `${prefix}.${k}`;
      flatten((node as Record<string, unknown>)[k], path, out);
    }
    return;
  }
  out.push([prefix, node === null || node === undefined ? "" : String(node)]);
}

function yamlToProperties(input: string, escapeUnicode: boolean): ToolResult {
  try {
    const docs = parseAllDocuments(input, { version: YAML_VERSION });
    if (!Array.isArray(docs) || docs.length === 0) return { ok: false, error: "No YAML content found." };
    const sections: string[] = [];
    let count = 0;
    for (const doc of docs) {
      if (doc.errors.length) return { ok: false, error: `Invalid YAML: ${doc.errors[0].message.split("\n")[0]}` };
      const value = doc.toJS({ maxAliasCount: MAX_ALIAS_COUNT }) as unknown;
      if (value !== null && value !== undefined && (typeof value !== "object" || Array.isArray(value))) {
        return { ok: false, error: "Spring configuration must be a map of keys at the top level." };
      }
      const pairs: [string, string][] = [];
      flatten(value ?? {}, "", pairs);
      count += pairs.length;
      sections.push(pairs.map(([k, v]) => `${escapeKey(k)}=${escapeValue(v, escapeUnicode)}`).join("\n"));
    }
    return {
      ok: true,
      output: sections.join("\n#---\n"),
      message: `Converted to ${plural(count, "property", "properties")}${docs.length > 1 ? ` in ${docs.length} documents (separated by #---)` : ""}.`,
    };
  } catch (e) {
    return { ok: false, error: `Invalid YAML: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}` };
  }
}

export function convertSpringConfig(input: string, { direction, escapeUnicode }: SpringConfigOptions): ToolResult {
  return direction === "properties-to-yaml" ? propertiesToYaml(input) : yamlToProperties(input, escapeUnicode);
}
