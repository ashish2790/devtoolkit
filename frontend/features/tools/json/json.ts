import type { ToolResult } from "@/components/tool-shell/types";
import { byteLength, formatBytes } from "@/lib/format";

export const MAX_JSON_DEPTH = 500;

export type JsonIndent = "2" | "4" | "tab";
export type JsonFormatOptions = { indent: JsonIndent; sortKeys: boolean };

type ParseResult = { ok: true; value: unknown } | { ok: false; error: string };

/** Engines report locations differently: V8 "(line 3 column 5)", Firefox "at line 3 column 5", or "position 42". */
function locate(message: string, input: string): { line: number; column: number } | null {
  const lineColumn = /line (\d+) column (\d+)/i.exec(message);
  if (lineColumn) return { line: Number(lineColumn[1]), column: Number(lineColumn[2]) };

  const position = /position (\d+)/i.exec(message);
  if (position) {
    const pos = Math.min(Number(position[1]), input.length);
    const before = input.slice(0, pos);
    return { line: before.split("\n").length, column: pos - before.lastIndexOf("\n") };
  }
  return null;
}

function cleanMessage(message: string): string {
  const cleaned = message
    .replace(/^JSON\.parse:\s*/i, "")
    .replace(/^JSON Parse error:\s*/i, "")
    .replace(/\s*(in JSON )?at position \d+.*$/i, "")
    .replace(/\s*at line \d+ column \d+.*$/i, "")
    .trim();
  return cleaned || "unexpected input";
}

export function describeJsonError(error: unknown, input: string): string {
  if (error instanceof RangeError) return "JSON is nested too deeply to process.";
  const message = error instanceof Error ? error.message : String(error);
  const location = locate(message, input);
  const detail = cleanMessage(message);
  return location
    ? `Invalid JSON at line ${location.line}, column ${location.column}: ${detail}`
    : `Invalid JSON: ${detail}`;
}

/** Nesting depth of a parsed value: 0 for primitives, 1 for a flat object or array. */
export function getJsonDepth(value: unknown): number {
  return measureDepth(value, Number.MAX_SAFE_INTEGER);
}

export const UNSAFE_INTEGER_WARNING =
  "Warning: some integers are larger than 2^53 and lost precision. Keep large IDs as strings.";

/**
 * JSON numbers become JavaScript doubles, so integers beyond 2^53 silently change.
 * Detects integer literals outside strings that cannot round-trip.
 */
export function hasUnsafeIntegers(input: string): boolean {
  const withoutStrings = input.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  for (const match of withoutStrings.matchAll(/-?\d+(\.\d+)?([eE][+-]?\d+)?/g)) {
    if (match[1] || match[2]) continue; // fractions and exponents are not integer IDs
    if (!Number.isSafeInteger(Number(match[0]))) return true;
  }
  return false;
}

function measureDepth(root: unknown, limit: number): number {
  let max = 0;
  const stack: [unknown, number][] = [[root, 1]];
  while (stack.length) {
    const [value, depth] = stack.pop()!;
    if (value !== null && typeof value === "object") {
      if (depth > max) max = depth;
      if (max > limit) return max;
      for (const child of Object.values(value)) stack.push([child, depth + 1]);
    }
  }
  return max;
}

export function parseJson(input: string): ParseResult {
  let value: unknown;
  try {
    value = JSON.parse(input);
  } catch (e) {
    return { ok: false, error: describeJsonError(e, input) };
  }
  if (measureDepth(value, MAX_JSON_DEPTH) > MAX_JSON_DEPTH) {
    return { ok: false, error: `JSON is nested more than ${MAX_JSON_DEPTH} levels deep.` };
  }
  return { ok: true, value };
}

/** Recursively sorts object keys. Uses defineProperty so a "__proto__" key stays an own property. */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value === null || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    Object.defineProperty(out, key, {
      value: sortKeysDeep((value as Record<string, unknown>)[key]),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return out;
}

export function formatJson(input: string, { indent, sortKeys }: JsonFormatOptions): ToolResult {
  const parsed = parseJson(input);
  if (!parsed.ok) return parsed;
  const value = sortKeys ? sortKeysDeep(parsed.value) : parsed.value;
  const output = JSON.stringify(value, null, indent === "tab" ? "\t" : Number(indent));
  const lines = output.split("\n").length;
  const message = `Formatted ${lines.toLocaleString("en-US")} ${lines === 1 ? "line" : "lines"}.`;
  return { ok: true, output, message: withPrecisionWarning(message, input) };
}

export function withPrecisionWarning(message: string, input: string): string {
  return hasUnsafeIntegers(input) ? `${message} ${UNSAFE_INTEGER_WARNING}` : message;
}

export function validateJson(input: string): ToolResult {
  const parsed = parseJson(input);
  if (!parsed.ok) return parsed;
  const value = parsed.value;
  const type = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;

  const lines = ["Valid JSON", `Top-level type: ${type}`];
  if (Array.isArray(value)) lines.push(`Items: ${value.length.toLocaleString("en-US")}`);
  else if (type === "object") lines.push(`Keys: ${Object.keys(value as object).length.toLocaleString("en-US")}`);
  lines.push(`Nesting depth: ${getJsonDepth(value)}`, `Size: ${formatBytes(byteLength(input))}`);
  if (hasUnsafeIntegers(input)) lines.push(UNSAFE_INTEGER_WARNING);

  return { ok: true, output: lines.join("\n"), message: "Valid JSON." };
}

export function minifyJson(input: string): ToolResult {
  const parsed = parseJson(input);
  if (!parsed.ok) return parsed;
  const output = JSON.stringify(parsed.value);
  const before = byteLength(input);
  const after = byteLength(output);
  const change = before ? Math.round((1 - after / before) * 100) : 0;
  const message = `Minified from ${formatBytes(before)} to ${formatBytes(after)} (${Math.abs(change)}% ${change >= 0 ? "smaller" : "larger"}).`;
  return { ok: true, output, message: withPrecisionWarning(message, input) };
}
