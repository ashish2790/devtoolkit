import Papa from "papaparse";
import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";
import { parseJson } from "../json/json";

export type InsertDialect = "postgresql" | "mysql" | "sqlserver" | "sqlite" | "oracle";
export type SqlInsertOptions = {
  table: string;
  dialect: InsertDialect;
  rowsPerStatement: "1" | "100" | "1000";
  createTable: boolean;
};

type Value = string | number | boolean | null;
type Row = Map<string, Value>;

export const MAX_ROWS = 50_000;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function fromJsonValue(v: unknown): Value {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  return JSON.stringify(v); // nested objects and arrays become JSON text
}

/** CSV cells are text; only unambiguous numbers and booleans are typed, so "007" stays "007". */
function fromCsvCell(cell: string): Value {
  if (cell === "" || cell === "NULL") return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(cell) && Number.isSafeInteger(Math.trunc(Number(cell)))) return Number(cell);
  if (/^(true|false)$/i.test(cell)) return cell.toLowerCase() === "true";
  return cell;
}

export function readRows(input: string): { columns: string[]; rows: Row[]; source: "JSON" | "CSV" } | { error: string } {
  const trimmed = input.trim();
  let rows: Row[];
  let source: "JSON" | "CSV";

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed = parseJson(trimmed);
    if (!parsed.ok) return { error: parsed.error };
    const items = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
    if (!items.every(isPlainObject)) return { error: "Each JSON item must be an object, like {\"id\": 1, \"name\": \"Ada\"}." };
    rows = (items as Record<string, unknown>[]).map((o) => new Map(Object.entries(o).map(([k, v]) => [k, fromJsonValue(v)])));
    source = "JSON";
  } else {
    const result = Papa.parse<Record<string, string>>(trimmed, {
      header: true,
      skipEmptyLines: "greedy",
      dynamicTyping: false,
      transformHeader: (h) => h.trim(),
    });
    const fatal = result.errors.find((e) => e.type === "Quotes");
    if (fatal) return { error: `Invalid CSV: ${fatal.message}. Check for an unclosed quote.` };
    rows = result.data.map(
      (r) => new Map(Object.entries(r).filter(([k]) => k !== "__parsed_extra").map(([k, v]) => [k, fromCsvCell(String(v ?? ""))])),
    );
    source = "CSV";
  }

  if (rows.length === 0) return { error: "No rows were found. Paste a JSON array of objects or CSV with a header row." };
  if (rows.length > MAX_ROWS) return { error: `There are ${rows.length.toLocaleString("en-US")} rows; the limit is ${MAX_ROWS.toLocaleString("en-US")}.` };

  const columns: string[] = [];
  for (const row of rows) for (const key of row.keys()) if (!columns.includes(key)) columns.push(key);
  if (columns.some((c) => !c.trim())) return { error: "Every column needs a name. Check the CSV header row." };
  return { columns, rows, source };
}

export function quoteIdentifier(name: string, dialect: InsertDialect): string {
  return name
    .split(".")
    .map((part) => {
      if (dialect === "mysql") return `\`${part.replace(/`/g, "``")}\``;
      if (dialect === "sqlserver") return `[${part.replace(/]/g, "]]")}]`;
      return `"${part.replace(/"/g, '""')}"`;
    })
    .join(".");
}

export function sqlLiteral(value: Value, dialect: InsertDialect): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") {
    return dialect === "sqlserver" || dialect === "oracle" ? (value ? "1" : "0") : value ? "TRUE" : "FALSE";
  }
  // MySQL treats backslash as an escape character by default, so it must be doubled too.
  const escaped = (dialect === "mysql" ? value.replace(/\\/g, "\\\\") : value).replace(/'/g, "''");
  const unicodePrefix = dialect === "sqlserver" && /[^\x00-\x7f]/.test(value) ? "N" : "";
  return `${unicodePrefix}'${escaped}'`;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;

export function inferColumnType(values: Value[], dialect: InsertDialect): string {
  const present = values.filter((v): v is Exclude<Value, null> => v !== null);
  const text = (maxLength: number) => {
    const n = Math.max(255, maxLength);
    if (dialect === "mysql") return n > 16_383 ? "TEXT" : `VARCHAR(${n})`;
    if (dialect === "sqlserver") return n > 4000 ? "NVARCHAR(MAX)" : `NVARCHAR(${n})`;
    if (dialect === "oracle") return n > 4000 ? "CLOB" : `VARCHAR2(${n} CHAR)`;
    return "TEXT";
  };
  if (present.length === 0) return text(0);

  if (present.every((v) => typeof v === "boolean")) {
    return { postgresql: "BOOLEAN", mysql: "BOOLEAN", sqlserver: "BIT", sqlite: "INTEGER", oracle: "NUMBER(1)" }[dialect];
  }
  if (present.every((v) => typeof v === "number")) {
    const nums = present as number[];
    if (nums.every(Number.isInteger)) {
      const small = nums.every((n) => n >= -2_147_483_648 && n <= 2_147_483_647);
      if (dialect === "oracle") return small ? "NUMBER(10)" : "NUMBER(19)";
      if (dialect === "sqlite") return "INTEGER";
      return small ? "INTEGER" : "BIGINT";
    }
    return { postgresql: "NUMERIC", mysql: "DECIMAL(19,4)", sqlserver: "DECIMAL(19,4)", sqlite: "NUMERIC", oracle: "NUMBER" }[dialect];
  }
  if (present.every((v) => typeof v === "string")) {
    const strings = present as string[];
    if (strings.every((s) => ISO_DATE.test(s))) return dialect === "sqlite" ? "TEXT" : "DATE";
    if (strings.every((s) => ISO_DATETIME.test(s))) {
      const zoned = strings.some((s) => /(Z|[+-]\d{2}:?\d{2})$/.test(s));
      return {
        postgresql: zoned ? "TIMESTAMPTZ" : "TIMESTAMP",
        mysql: "DATETIME",
        sqlserver: zoned ? "DATETIMEOFFSET" : "DATETIME2",
        sqlite: "TEXT",
        oracle: zoned ? "TIMESTAMP WITH TIME ZONE" : "TIMESTAMP",
      }[dialect];
    }
  }
  return text(Math.max(...present.map((v) => String(v).length)));
}

export function generateInserts(input: string, options: SqlInsertOptions): ToolResult {
  const table = options.table.trim();
  if (!table) return { ok: false, error: "Enter a table name." };

  const read = readRows(input);
  if ("error" in read) return { ok: false, error: read.error };
  const { columns, rows, source } = read;
  const { dialect } = options;

  const notes: string[] = [];
  let perStatement = Number(options.rowsPerStatement);
  if (dialect === "oracle" && perStatement > 1) {
    perStatement = 1;
    notes.push("Oracle uses one INSERT per row here, because multi-row VALUES needs Oracle 23ai.");
  }

  const tableSql = quoteIdentifier(table, dialect);
  const columnSql = columns.map((c) => quoteIdentifier(c, dialect)).join(", ");
  const tuple = (row: Row) => `(${columns.map((c) => sqlLiteral(row.get(c) ?? null, dialect)).join(", ")})`;

  const parts: string[] = [];
  if (options.createTable) {
    const defs = columns.map((c) => `    ${quoteIdentifier(c, dialect)} ${inferColumnType(rows.map((r) => r.get(c) ?? null), dialect)}`);
    parts.push(`CREATE TABLE ${tableSql} (\n${defs.join(",\n")}\n);`);
    notes.push("Column types are inferred from the data; review them and add keys and constraints.");
  }

  let statements = 0;
  for (let i = 0; i < rows.length; i += perStatement) {
    const chunk = rows.slice(i, i + perStatement);
    statements++;
    parts.push(
      chunk.length === 1
        ? `INSERT INTO ${tableSql} (${columnSql}) VALUES ${tuple(chunk[0])};`
        : `INSERT INTO ${tableSql} (${columnSql}) VALUES\n${chunk.map((r) => `    ${tuple(r)}`).join(",\n")};`,
    );
  }

  const message = [
    `Generated ${plural(statements, "INSERT statement")} for ${plural(rows.length, "row")} and ${plural(columns.length, "column")} from ${source}.`,
    ...notes,
    "Review the SQL before running it; in application code, use bind parameters instead of building SQL strings.",
  ].join(" ");
  return { ok: true, output: parts.join("\n\n"), message };
}
