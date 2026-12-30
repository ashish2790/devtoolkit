import type { ToolResult } from "@/components/tool-shell/types";

export type SqlDialect =
  | "sql"
  | "postgresql"
  | "mysql"
  | "mariadb"
  | "plsql"
  | "transactsql"
  | "sqlite"
  | "bigquery"
  | "snowflake";

export type SqlFormatOptions = {
  dialect: SqlDialect;
  keywordCase: "upper" | "lower" | "preserve";
  indent: "2" | "4";
};

type SqlFormatterModule = typeof import("sql-formatter");
let loading: Promise<SqlFormatterModule> | null = null;

/** Loaded on first use so the formatter is not part of other pages' bundles. */
function loadFormatter(): Promise<SqlFormatterModule> {
  loading ??= import("sql-formatter");
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

/** Formats SQL as text. The query is never executed or sent anywhere. */
export async function formatSql(input: string, { dialect, keywordCase, indent }: SqlFormatOptions): Promise<ToolResult> {
  let lib: SqlFormatterModule;
  try {
    lib = await loadFormatter();
  } catch {
    return { ok: false, error: "The SQL formatter could not be loaded. Check your connection and reload the page." };
  }

  try {
    const output = lib.format(input, {
      language: dialect,
      keywordCase,
      dataTypeCase: keywordCase,
      tabWidth: Number(indent),
      linesBetweenQueries: 1,
    });
    const lines = output.split("\n").length;
    return { ok: true, output, message: `Formatted ${lines.toLocaleString("en-US")} ${lines === 1 ? "line" : "lines"}.` };
  } catch (e) {
    const detail = (e instanceof Error ? e.message : String(e)).split("\n")[0].trim();
    const hint = dialect === "sql" ? " If the query uses database-specific syntax, choose your database's dialect." : "";
    return { ok: false, error: `This SQL could not be formatted: ${detail}${hint}` };
  }
}
