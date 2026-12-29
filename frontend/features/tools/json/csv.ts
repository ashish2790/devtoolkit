import Papa from "papaparse";
import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";
import { parseJson, withPrecisionWarning } from "./json";

export type JsonToCsvOptions = {
  delimiter: "," | ";" | "\t";
  flatten: boolean;
  /** Prefix cells starting with = + - @ so spreadsheets do not run them as formulas. */
  escapeFormulas: boolean;
};

export type CsvToJsonOptions = {
  delimiter: "auto" | "," | ";" | "\t" | "|";
  header: boolean;
  /** Convert numbers and booleans. Integers beyond 2^53 stay strings. */
  dynamicTyping: boolean;
};

type Cell = string | number | boolean | null;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function toCell(value: unknown): Cell {
  if (value === undefined || value === null) return null;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return JSON.stringify(value);
}

/** Flattens nested objects to dot paths. Maps avoid special handling of keys like "__proto__". */
function flatten(value: Record<string, unknown>, prefix = "", into = new Map<string, unknown>()) {
  for (const [key, child] of Object.entries(value)) {
    const path = `${prefix}${key}`;
    if (isPlainObject(child) && Object.keys(child).length > 0) flatten(child, `${path}.`, into);
    else into.set(path, child);
  }
  return into;
}

export function jsonToCsv(input: string, options: JsonToCsvOptions): ToolResult {
  const parsed = parseJson(input);
  if (!parsed.ok) return parsed;

  const rows = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  if (rows.length === 0) return { ok: false, error: "The JSON array is empty, so there are no rows to convert." };

  const records = rows.map((row) =>
    isPlainObject(row)
      ? options.flatten
        ? flatten(row)
        : new Map(Object.entries(row))
      : new Map<string, unknown>([["value", row]]),
  );

  const fields: string[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    for (const key of record.keys()) {
      if (!seen.has(key)) {
        seen.add(key);
        fields.push(key);
      }
    }
  }

  const data = records.map((record) => fields.map((field) => toCell(record.get(field))));
  const output = Papa.unparse(
    { fields, data },
    { delimiter: options.delimiter, escapeFormulae: options.escapeFormulas, newline: "\r\n" },
  );

  const message = `Converted ${plural(rows.length, "row")} and ${plural(fields.length, "column")}.`;
  return { ok: true, output, message: withPrecisionWarning(message, input) };
}

export function csvToJson(input: string, options: CsvToJsonOptions): ToolResult {
  const result = Papa.parse<unknown>(input, {
    header: options.header,
    delimiter: options.delimiter === "auto" ? "" : options.delimiter,
    dynamicTyping: options.dynamicTyping,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const fatal = result.errors.find((e) => e.type === "Quotes");
  if (fatal) {
    const where = typeof fatal.row === "number" ? ` near data row ${fatal.row + 1}` : "";
    return { ok: false, error: `Invalid CSV${where}: ${fatal.message}. Check for an unclosed quote.` };
  }
  if (result.data.length === 0) {
    return {
      ok: false,
      error: options.header ? "Only a header row was found. Add at least one data row." : "No rows found.",
    };
  }

  const mismatched = new Set(
    result.errors.filter((e) => e.type === "FieldMismatch").map((e) => e.row),
  ).size;
  let message = `Converted ${plural(result.data.length, "row")}.`;
  if (mismatched) message += ` ${plural(mismatched, "row")} had a different number of fields than the header.`;

  return { ok: true, output: JSON.stringify(result.data, null, 2), message };
}
