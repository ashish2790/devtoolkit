/**
 * Lightweight, non-executing reader for Java source text. It recognizes type declarations,
 * fields, record components and enum constants well enough for code generation helpers.
 * It is not a compiler: unusual syntax is skipped rather than rejected.
 */

export type JavaField = {
  name: string;
  type: string;
  modifiers: string[];
  /** Raw annotations, e.g. '@JsonProperty("user_id")'. */
  annotations: string[];
  initializer?: string;
};

export type JavaMember = {
  kind: "statement" | "block";
  /** Comment-free text. */
  text: string;
  /** Offsets into the original source (comments preserved there). */
  start: number;
  end: number;
};

export type JavaType = {
  kind: "class" | "record" | "enum" | "interface";
  name: string;
  topLevel: boolean;
  annotations: string[];
  modifiers: string[];
  /** Text between the name and the opening brace: generics, extends, implements. */
  header: string;
  extendsName?: string;
  fields: JavaField[];
  members: JavaMember[];
  enumConstants: string[];
};

/** If a string, char or text-block literal starts at i, returns the index after it; otherwise i. */
export function literalEnd(src: string, i: number): number {
  if (src.startsWith('"""', i)) {
    const end = src.indexOf('"""', i + 3);
    return end === -1 ? src.length : end + 3;
  }
  const quote = src[i];
  if (quote !== '"' && quote !== "'") return i;
  let j = i + 1;
  while (j < src.length && src[j] !== quote && src[j] !== "\n") {
    if (src[j] === "\\") j++;
    j++;
  }
  return Math.min(j + 1, src.length);
}

/** Replaces comments with spaces (keeping line breaks) so offsets still match the original. */
export function stripComments(src: string): string {
  let out = "";
  let i = 0;
  while (i < src.length) {
    if (src.startsWith("//", i)) {
      const end = src.indexOf("\n", i);
      const stop = end === -1 ? src.length : end;
      out += " ".repeat(stop - i);
      i = stop;
    } else if (src.startsWith("/*", i)) {
      const end = src.indexOf("*/", i + 2);
      const stop = end === -1 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\n]/g, " ");
      i = stop;
    } else {
      const lit = literalEnd(src, i);
      if (lit > i) {
        out += src.slice(i, lit);
        i = lit;
      } else {
        out += src[i];
        i++;
      }
    }
  }
  return out;
}

function matching(src: string, open: number, openChar: string, closeChar: string): number {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const lit = literalEnd(src, i);
    if (lit > i) {
      i = lit - 1;
      continue;
    }
    if (src[i] === openChar) depth++;
    else if (src[i] === closeChar && --depth === 0) return i;
  }
  return -1;
}

/** Splits on a separator that is not nested inside (), <>, [] or {}. */
export function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const lit = literalEnd(text, i);
    if (lit > i) {
      i = lit - 1;
      continue;
    }
    const c = text[i];
    if ("(<[{".includes(c)) depth++;
    else if (")>]}".includes(c)) depth = Math.max(0, depth - 1);
    else if (c === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function indexOfTopLevel(text: string, char: string): number {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const lit = literalEnd(text, i);
    if (lit > i) {
      i = lit - 1;
      continue;
    }
    const c = text[i];
    if ("(<[{".includes(c)) depth++;
    else if (")>]}".includes(c)) depth = Math.max(0, depth - 1);
    else if (c === char && depth === 0 && (char !== "=" || (text[i + 1] !== "=" && !"=<>!".includes(text[i - 1] ?? "")))) {
      return i;
    }
  }
  return -1;
}

/** Splits a type body into top-level statements (fields) and blocks (methods, nested types, initializers). */
export function splitMembers(src: string, bodyStart: number, bodyEnd: number): JavaMember[] {
  const members: JavaMember[] = [];
  let segStart = bodyStart;
  let i = bodyStart;

  const push = (kind: JavaMember["kind"], end: number) => {
    const raw = src.slice(segStart, end);
    const lead = raw.length - raw.trimStart().length;
    const text = raw.trim();
    if (text && text !== ";") members.push({ kind, text, start: segStart + lead, end });
  };

  while (i < bodyEnd) {
    const lit = literalEnd(src, i);
    if (lit > i) {
      i = lit;
      continue;
    }
    const c = src[i];
    if (c === ";") {
      push("statement", i);
      segStart = i + 1;
      i++;
    } else if (c === "{") {
      const close = matching(src, i, "{", "}");
      const end = close === -1 ? bodyEnd : close;
      if (indexOfTopLevel(src.slice(segStart, i), "=") !== -1) {
        i = end + 1; // initializer braces (array literal, lambda, anonymous class): same statement
      } else {
        push("block", end + 1);
        segStart = end + 1;
        i = end + 1;
      }
    } else {
      i++;
    }
  }
  return members;
}

const ANNOTATION = /^@([\w.]+)(\s*\((?:[^()]|\([^()]*\))*\))?\s*/;
const MODIFIER = /^(public|protected|private|static|final|transient|volatile|abstract|default)\s+/;
const NOT_TYPES = new Set(["return", "throw", "new", "else", "case", "package", "import"]);

/** Parses "annotations modifiers Type name [= init]" (also used for record components). */
export function parseField(statement: string): JavaField[] | null {
  let rest = statement.trim();
  const annotations: string[] = [];
  const modifiers: string[] = [];
  for (;;) {
    const a = ANNOTATION.exec(rest);
    if (a) {
      annotations.push(a[0].trim());
      rest = rest.slice(a[0].length);
      continue;
    }
    const m = MODIFIER.exec(rest);
    if (m) {
      modifiers.push(m[1]);
      rest = rest.slice(m[0].length);
      continue;
    }
    break;
  }

  const eq = indexOfTopLevel(rest, "=");
  const declaration = (eq === -1 ? rest : rest.slice(0, eq)).trim();
  const initializer = eq === -1 ? undefined : rest.slice(eq + 1).trim();

  const m = /^([\s\S]*?[\w$>\]])\s+([\w$]+(?:\s*,\s*[\w$]+)*)$/.exec(declaration);
  if (!m) return null;
  const type = m[1].replace(/\s+/g, " ").trim();
  if (!/^[\w$.]+(\s*<[\s\S]*>)?(\s*\[\s*\])*(\.\.\.)?$/.test(type) || NOT_TYPES.has(type)) return null;

  const names = m[2].split(",").map((n) => n.trim());
  return names.map((name, i) => ({
    name,
    type,
    modifiers,
    annotations,
    initializer: i === names.length - 1 ? initializer : undefined,
  }));
}

const DECLARATION =
  /((?:@[\w.]+(?:\s*\((?:[^()]|\([^()]*\))*\))?\s*)*)((?:(?:public|protected|private|static|final|abstract|sealed|non-sealed|strictfp)\s+)*)(?<![\w$.@])(class|record|enum|interface)\s+([A-Za-z_$][\w$]*)/g;

export function parseJavaTypes(source: string): JavaType[] {
  const src = stripComments(source);
  const types: JavaType[] = [];
  let depth = 0;
  let scanned = 0;

  for (const m of src.matchAll(DECLARATION)) {
    // Track brace depth up to this declaration to know whether it is top-level.
    for (; scanned < m.index; scanned++) {
      const lit = literalEnd(src, scanned);
      if (lit > scanned) {
        scanned = lit - 1;
        continue;
      }
      if (src[scanned] === "{") depth++;
      else if (src[scanned] === "}") depth = Math.max(0, depth - 1);
    }

    const kind = m[3] as JavaType["kind"];
    const name = m[4];
    const afterName = m.index + m[0].length;
    let headerEnd = afterName;
    const fields: JavaField[] = [];

    if (kind === "record") {
      const open = src.indexOf("(", afterName);
      const close = open === -1 ? -1 : matching(src, open, "(", ")");
      if (close === -1) continue;
      for (const component of splitTopLevel(src.slice(open + 1, close), ",")) {
        fields.push(...(parseField(component) ?? []));
      }
      headerEnd = close + 1;
    }

    const brace = src.indexOf("{", headerEnd);
    if (brace === -1) continue;
    const bodyEnd = matching(src, brace, "{", "}");
    if (bodyEnd === -1) continue;
    const header = src.slice(afterName, brace).replace(/\s+/g, " ").trim();

    const members = splitMembers(src, brace + 1, bodyEnd);
    let enumConstants: string[] = [];
    if (kind === "enum") {
      const body = src.slice(brace + 1, bodyEnd);
      const semicolon = indexOfTopLevel(body, ";");
      enumConstants = splitTopLevel(semicolon === -1 ? body : body.slice(0, semicolon), ",")
        .map((c) => /^(?:@[\w.]+(?:\([^)]*\))?\s*)*([A-Za-z_$][\w$]*)/.exec(c)?.[1])
        .filter((c): c is string => Boolean(c));
    } else {
      for (const member of members) {
        if (member.kind === "statement") fields.push(...(parseField(member.text) ?? []));
      }
    }

    types.push({
      kind,
      name,
      topLevel: depth === 0,
      annotations: (m[1].match(/@[\w.]+(?:\s*\((?:[^()]|\([^()]*\))*\))?/g) ?? []).map((a) => a.trim()),
      modifiers: m[2].trim() ? m[2].trim().split(/\s+/) : [],
      header,
      extendsName: /\bextends\s+([\w$.]+)/.exec(header)?.[1]?.split(".").pop(),
      fields,
      members,
      enumConstants,
    });
  }
  return types;
}

export type ParsedType = { name: string; args: ParsedType[]; array: number };

/** Parses a Java type expression like "Map<String, List<Item>>[]" into a tree. */
export function parseTypeExpression(input: string): ParsedType {
  const s = input.replace(/@[\w.]+(\([^)]*\))?\s*/g, "").trim();
  let i = 0;
  const skip = () => {
    while (s[i] === " ") i++;
  };

  function parse(): ParsedType {
    skip();
    if (s[i] === "?") {
      i++;
      skip();
      const bound = /^(extends|super)\b/.exec(s.slice(i));
      if (bound) {
        i += bound[0].length;
        return parse();
      }
      return { name: "Object", args: [], array: 0 };
    }
    const id = /^[\w$]+(?:\.[\w$]+)*/.exec(s.slice(i)); // dots only between identifiers, so "String..." stays varargs
    const name = id ? id[0] : "Object";
    i += id ? id[0].length : 1;
    skip();

    const args: ParsedType[] = [];
    if (s[i] === "<") {
      i++;
      while (i < s.length && s[i] !== ">") {
        const before = i;
        args.push(parse());
        skip();
        if (s[i] === ",") i++;
        if (i === before) i++;
      }
      i++;
    }

    let array = 0;
    skip();
    while (s[i] === "[") {
      const close = s.indexOf("]", i);
      i = close === -1 ? s.length : close + 1;
      array++;
      skip();
    }
    if (s.startsWith("...", i)) {
      i += 3;
      array++;
    }
    return { name: name.split(".").pop() || "Object", args, array };
  }

  return parse();
}

export function annotationName(annotation: string): string {
  return /^@([\w.]+)/.exec(annotation)?.[1].split(".").pop() ?? "";
}

/** Value of the first string argument, e.g. @JsonProperty("user_id") or @JsonProperty(value = "x"). */
export function annotationStringValue(annotation: string): string | undefined {
  return /\(\s*(?:value\s*=\s*)?"((?:[^"\\]|\\.)*)"/.exec(annotation)?.[1];
}
