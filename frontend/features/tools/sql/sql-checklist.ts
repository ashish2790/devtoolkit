import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";

export type SqlCheckDialect = "postgresql" | "mysql" | "sqlserver" | "oracle" | "generic";
export type SqlChecklistOptions = { dialect: SqlCheckDialect };

export type Severity = "high" | "medium" | "info";
export type Finding = { severity: Severity; title: string; detail: string };

export const MAX_SQL_LENGTH = 200_000;

/**
 * Removes comments and replaces string literals with '?', so keywords inside strings
 * are ignored. Quoted identifiers ("x", `x`, [x]) are kept. Nothing is executed.
 */
export function maskSql(sql: string): { masked: string; literals: number } {
  let out = "";
  let literals = 0;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      out += "\n";
    } else if (c === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 1;
      out += " ";
    } else if (c === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") j += 2;
        else if (sql[j] === "'") break;
        else j++;
      }
      // Keep a marker for literals that start with %, for the leading-wildcard check.
      out += sql[i + 1] === "%" ? "'%?'" : "'?'";
      literals++;
      i = j;
    } else {
      out += c;
    }
  }
  return { masked: out, literals };
}

/** Splits on semicolons outside parentheses. */
function splitStatements(masked: string): string[] {
  const statements: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < masked.length; i++) {
    const c = masked[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (c === ";" && depth === 0) {
      statements.push(masked.slice(start, i));
      start = i + 1;
    }
  }
  statements.push(masked.slice(start));
  return statements.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
}

/** Replaces every parenthesized group with "()" so only top-level clauses remain. */
function topLevel(s: string): string {
  let prev = "";
  let cur = s;
  while (cur !== prev) {
    prev = cur;
    cur = cur.replace(/\([^()]*\)/g, "()");
  }
  return cur;
}

const CLAUSE_END = /\b(GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|FETCH|UNION|INTERSECT|EXCEPT|RETURNING|FOR UPDATE|WINDOW)\b/i;

const sticky = (re: RegExp) => new RegExp(re.source, "iy");
const wordStart = (s: string, i: number) => /[A-Za-z]/.test(s[i]) && !/\w/.test(s[i - 1] ?? "");

/** Text of a top-level clause (with nested groups intact), e.g. the WHERE condition. */
function clause(s: string, keyword: RegExp, end: RegExp = CLAUSE_END): string | null {
  const start = sticky(keyword);
  const stop = sticky(end);
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (depth === 0 && wordStart(s, i)) {
      start.lastIndex = i;
      const m = start.exec(s);
      if (!m) continue;
      const from = i + m[0].length;
      let d = 0;
      for (let j = from; j < s.length; j++) {
        if (s[j] === "(") d++;
        else if (s[j] === ")") d--;
        else if (d === 0 && wordStart(s, j)) {
          stop.lastIndex = j;
          if (stop.exec(s)) return s.slice(from, j);
        }
      }
      return s.slice(from);
    }
  }
  return null;
}

function statementType(s: string): string {
  const top = topLevel(s).toUpperCase();
  return /\b(SELECT|INSERT|UPDATE|DELETE|MERGE|CREATE|ALTER|DROP|TRUNCATE|GRANT|REVOKE)\b/.exec(top)?.[1] ?? "UNKNOWN";
}

function tablesIn(s: string): string[] {
  const names = new Set<string>();
  const ident = String.raw`((?:"[^"]+"|\x60[^\x60]+\x60|\[[^\]]+\]|[A-Za-z_][\w$]*)(?:\.(?:"[^"]+"|\x60[^\x60]+\x60|\[[^\]]+\]|[A-Za-z_][\w$]*))*)`;
  const re = new RegExp(String.raw`\b(?:FROM|JOIN|UPDATE|INTO|TABLE)\s+(?:ONLY\s+)?${ident}`, "gi");
  for (const m of s.matchAll(re)) {
    if (!/^(SELECT|LATERAL|UNNEST)$/i.test(m[1])) names.add(m[1]);
  }
  return [...names];
}

export function checkStatement(s: string): Finding[] {
  const findings: Finding[] = [];
  const add = (severity: Severity, title: string, detail: string) => findings.push({ severity, title, detail });
  const type = statementType(s);
  const top = topLevel(s);
  const where = clause(s, /WHERE\b/i);

  if ((type === "UPDATE" || type === "DELETE") && !/\bWHERE\b/i.test(top)) {
    add("high", `${type} without WHERE`, "This changes every row in the table. Add a WHERE condition, and run it inside a transaction you can roll back.");
  }
  if (type === "DROP" || type === "TRUNCATE") {
    add("high", `${type} removes data permanently`, "Make sure a recent backup exists and you are connected to the right database.");
  }
  if (/\bSELECT\s+(?:DISTINCT\s+|TOP\s+\d+\s+)?(?:[\w"`[\].]+\.)?\*/i.test(s)) {
    add("medium", "SELECT *", "List only the columns you need. It reduces I/O, enables index-only scans and keeps the query stable when columns are added.");
  }
  if (/\bINSERT\s+INTO\s+[^\s(]+\s+(VALUES|SELECT)\b/i.test(s)) {
    add("medium", "INSERT without a column list", "Name the target columns so the statement keeps working if the table's column order changes.");
  }
  if (/\bLIKE\s+(?:CONCAT\s*\(\s*)?'%/i.test(s)) {
    add("medium", "LIKE with a leading wildcard", "A pattern starting with % cannot use a normal B-tree index. In PostgreSQL consider a pg_trgm GIN index, or a full-text index.");
  }
  if (where && /\b(LOWER|UPPER|TRIM|DATE|YEAR|MONTH|CAST|COALESCE|SUBSTR|SUBSTRING|TO_CHAR|DATE_TRUNC|DATE_FORMAT|EXTRACT|CONVERT|ISNULL|NVL)\s*\(/i.test(where)) {
    add("medium", "Function applied to a column in WHERE", "Wrapping a column in a function (for example LOWER(email) or YEAR(created_at)) usually prevents index use. Rewrite as a range, or add an expression index.");
  }
  if (/\bNOT\s+IN\s*\(\s*SELECT\b/i.test(s)) {
    add("medium", "NOT IN with a subquery", "If the subquery returns any NULL, NOT IN matches no rows. NOT EXISTS is safer and often faster.");
  }
  for (const m of s.matchAll(/\bIN\s*\(([^()]*)\)/gi)) {
    const items = m[1].split(",").length;
    if (items > 100) {
      add("medium", `IN list with ${items} values`, "Very long IN lists are slow to parse and plan. Use a temporary table, a join, or an array parameter (PostgreSQL: = ANY(?)).");
      break;
    }
  }
  const offset = /\bOFFSET\s+(\d+)/i.exec(s) ?? /\bLIMIT\s+(\d+)\s*,/i.exec(s);
  if (offset && Number(offset[1]) > 1000) {
    add("medium", `Large OFFSET (${offset[1]})`, "The database still reads and discards every skipped row. Use keyset pagination: WHERE id > :lastId ORDER BY id LIMIT n.");
  }
  const from = clause(s, /FROM\b/i, /\b(WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|FETCH|UNION|RETURNING|FOR UPDATE)\b/i);
  if (from && type === "SELECT") {
    if (/,/.test(topLevel(from))) {
      add("medium", "Comma-separated tables in FROM", "Implicit joins make it easy to forget a join condition and multiply rows. Use explicit JOIN ... ON.");
    }
    const joins = topLevel(from).split(/\bJOIN\b/i).slice(1);
    const previous = topLevel(from).split(/\bJOIN\b/i);
    joins.forEach((segment, i) => {
      const isCross = /\b(CROSS|NATURAL)\s*$/i.test(previous[i]);
      if (!isCross && !/\b(ON|USING)\b/i.test(segment)) {
        add("high", "JOIN without ON", "A join without a condition returns every combination of rows (a Cartesian product).");
      }
    });
  }
  const selectList = clause(s, /SELECT\b/i, /\bFROM\b/i);
  if (selectList && /\(\s*SELECT\b/i.test(selectList)) {
    add("medium", "Subquery in the SELECT list", "A correlated subquery per column can run once per row. A JOIN or a lateral join is often faster.");
  }
  if (/\bUNION\b(?!\s+ALL)/i.test(top)) {
    add("info", "UNION removes duplicates", "UNION sorts or hashes the result to remove duplicates. Use UNION ALL when duplicates cannot occur or do not matter.");
  }
  if (type === "SELECT" && /\bDISTINCT\b/i.test(top)) {
    add("info", "DISTINCT", "DISTINCT sometimes hides a join that multiplies rows. Check that the joins are correct before relying on it.");
  }
  if (type === "SELECT" && /\bORDER BY\b/i.test(top) && !/\b(LIMIT|TOP|FETCH)\b/i.test(top)) {
    add("info", "ORDER BY without a row limit", "The whole result is sorted. That is fine for small results; for large ones add LIMIT or an index that matches the ORDER BY.");
  }
  if (where && /\bOR\b/i.test(topLevel(where))) {
    add("info", "OR in WHERE", "OR across different columns can prevent index use. Check the plan; UNION ALL of two indexed queries can be faster.");
  }
  if (where && (/'%?\?'/.test(where) || /[=<>]\s*-?\d/.test(where))) {
    add("info", "Literal values in WHERE", "In application code, pass values as bind parameters (PreparedStatement, JPA :param) to prevent SQL injection and reuse query plans.");
  }
  if (/\bFOR UPDATE\b/i.test(top)) {
    add("info", "SELECT ... FOR UPDATE", "Rows stay locked until the transaction ends. Keep the transaction short and lock rows in a consistent order to avoid deadlocks.");
  }
  return findings;
}

const PLAN_HELP: Record<SqlCheckDialect, string[]> = {
  postgresql: [
    "EXPLAIN (ANALYZE, BUFFERS) <query>;",
    "ANALYZE runs the query. For INSERT, UPDATE or DELETE wrap it: BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;",
    "Look for Seq Scan on large tables and rows estimates far from actual rows.",
  ],
  mysql: [
    "EXPLAIN FORMAT=TREE <query>;   (plan only)",
    "EXPLAIN ANALYZE <query>;       (MySQL 8.0.18+, runs the query)",
    "Look for type = ALL (full table scan) and large rows values.",
  ],
  sqlserver: [
    "SET STATISTICS IO, TIME ON;  then run the query with \"Include Actual Execution Plan\" in SSMS or Azure Data Studio.",
    "SET SHOWPLAN_XML ON;  shows the estimated plan without running the query.",
    "Look for Table Scan / Clustered Index Scan, Key Lookups and missing-index hints.",
  ],
  oracle: [
    "EXPLAIN PLAN FOR <query>;",
    "SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY);",
    "Look for TABLE ACCESS FULL on large tables and cardinality estimates far from reality.",
  ],
  generic: [
    "Run your database's EXPLAIN command on the query and look for full table scans on large tables.",
    "Compare estimated rows with actual rows; large differences mean statistics are stale.",
  ],
};

const SEVERITY_LABEL: Record<Severity, string> = { high: "High", medium: "Medium", info: "Info" };

export function checkSql(input: string, { dialect }: SqlChecklistOptions): ToolResult {
  if (input.length > MAX_SQL_LENGTH) {
    return { ok: false, error: `The SQL is longer than ${MAX_SQL_LENGTH.toLocaleString("en-US")} characters.` };
  }
  const { masked } = maskSql(input);
  const statements = splitStatements(masked);
  if (statements.length === 0) return { ok: false, error: "No SQL statement was found." };

  const lines: string[] = [];
  let high = 0;
  let medium = 0;
  let total = 0;

  statements.forEach((s, i) => {
    const findings = checkStatement(s);
    total += findings.length;
    high += findings.filter((f) => f.severity === "high").length;
    medium += findings.filter((f) => f.severity === "medium").length;

    const tables = tablesIn(s);
    if (i > 0) lines.push("");
    lines.push(`Statement ${i + 1}: ${statementType(s)}${tables.length ? ` on ${tables.join(", ")}` : ""}`);
    if (findings.length === 0) lines.push("  No common problems found.");
    const order: Severity[] = ["high", "medium", "info"];
    for (const f of [...findings].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity))) {
      lines.push(`  [${SEVERITY_LABEL[f.severity]}] ${f.title}`, `      ${f.detail}`);
    }
  });

  lines.push(
    "",
    "Check the real execution plan",
    ...PLAN_HELP[dialect].map((l) => `  ${l}`),
    "",
    "Also check",
    "  Indexes exist on columns used in JOIN, WHERE and ORDER BY.",
    "  Table statistics are up to date.",
    "  The query is tested with production-sized data.",
  );

  const message =
    total === 0
      ? `Checked ${plural(statements.length, "statement")}: no common problems found. This checklist reads the text only; the execution plan has the final word.`
      : `Checked ${plural(statements.length, "statement")}: ${plural(total, "finding")} (${high} high, ${medium} medium). The query was not executed.`;
  return { ok: true, output: lines.join("\n"), message };
}
