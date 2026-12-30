import { describe, expect, it } from "vitest";
import { checkSql, maskSql, type SqlCheckDialect } from "@/features/tools/sql/sql-checklist";
import { formatSql, type SqlFormatOptions } from "@/features/tools/sql/sql-format";
import { generateInserts, inferColumnType, quoteIdentifier, sqlLiteral, type SqlInsertOptions } from "@/features/tools/sql/sql-insert";

describe("formatSql", () => {
  const fmt = (input: string, options: Partial<SqlFormatOptions> = {}) =>
    formatSql(input, { dialect: "postgresql", keywordCase: "upper", indent: "2", ...options });

  it("formats with upper-case keywords and the chosen indentation", async () => {
    const result = await fmt("select c.id, c.email from customers c join orders o on o.customer_id = c.id where o.total > 10");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toMatch(/^SELECT\n  c\.id,\n  c\.email\nFROM\n  customers c\n  JOIN orders o ON o\.customer_id = c\.id\nWHERE\n  o\.total > 10$/);

    const four = await fmt("select a from t", { indent: "4", keywordCase: "lower" });
    expect(four.ok && four.output).toBe("select\n    a\nfrom\n    t");
  });

  it("explains SQL it cannot read", async () => {
    const result = await fmt("SELECT 'unclosed");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^This SQL could not be formatted: /);
  });
});

describe("generateInserts", () => {
  const gen = (input: string, options: Partial<SqlInsertOptions> = {}) =>
    generateInserts(input, { table: "customers", dialect: "postgresql", rowsPerStatement: "100", createTable: false, ...options });

  const customers = JSON.stringify([
    { id: 1, email: "ada@example.com", active: true, created_at: "2026-01-15T09:30:00Z" },
    { id: 2, email: "o'hara@example.com", active: false, created_at: "2026-01-16T10:00:00Z", tags: ["vip"] },
  ]);

  it("writes a multi-row INSERT with escaped values and the union of columns", () => {
    const result = gen(customers);
    expect(result.ok && result.output).toBe(
      [
        'INSERT INTO "customers" ("id", "email", "active", "created_at", "tags") VALUES',
        "    (1, 'ada@example.com', TRUE, '2026-01-15T09:30:00Z', NULL),",
        "    (2, 'o''hara@example.com', FALSE, '2026-01-16T10:00:00Z', '[\"vip\"]');",
      ].join("\n"),
    );
    expect(result.ok && result.message).toContain("Generated 1 INSERT statement for 2 rows and 5 columns from JSON.");
  });

  it("can write one statement per row, and always does for Oracle", () => {
    const single = gen(customers, { rowsPerStatement: "1" });
    expect(single.ok && single.output.split("\n")).toHaveLength(3); // 2 statements and a blank line
    const oracle = gen(customers, { dialect: "oracle" });
    expect(oracle.ok && oracle.output.match(/INSERT INTO/g)).toHaveLength(2);
    expect(oracle.ok && oracle.message).toContain("Oracle 23ai");
  });

  it("reads CSV, keeping leading zeros and turning empty cells into NULL", () => {
    const result = gen('sku,name,price,stock\n007-X,"Mouse, wireless",24.50,\nKB-01,Keyboard,89,12', {
      table: "catalog.products",
      createTable: true,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toContain(
      'CREATE TABLE "catalog"."products" (\n    "sku" TEXT,\n    "name" TEXT,\n    "price" NUMERIC,\n    "stock" INTEGER\n);',
    );
    expect(result.output).toContain("('007-X', 'Mouse, wireless', 24.5, NULL)");
  });

  it("explains unusable input", () => {
    expect(!gen("[1, 2]").ok).toBe(true);
    expect(!gen("a,b").ok).toBe(true);
    const noTable = generateInserts(customers, { table: " ", dialect: "postgresql", rowsPerStatement: "1", createTable: false });
    expect(!noTable.ok && noTable.error).toBe("Enter a table name.");
  });
});

describe("SQL quoting and types", () => {
  it("quotes identifiers per database, escaping the quote character", () => {
    expect(quoteIdentifier('public.my"table', "postgresql")).toBe('"public"."my""table"');
    expect(quoteIdentifier("my`table", "mysql")).toBe("`my``table`");
    expect(quoteIdentifier("my]table", "sqlserver")).toBe("[my]]table]");
  });

  it("escapes string literals per database", () => {
    expect(sqlLiteral("it's", "postgresql")).toBe("'it''s'");
    expect(sqlLiteral("C:\\temp", "postgresql")).toBe("'C:\\temp'");
    expect(sqlLiteral("C:\\temp", "mysql")).toBe("'C:\\\\temp'");
    expect(sqlLiteral("Grüß", "sqlserver")).toBe("N'Grüß'");
    expect(sqlLiteral(true, "sqlserver")).toBe("1");
    expect(sqlLiteral(null, "mysql")).toBe("NULL");
  });

  it("infers column types from values", () => {
    expect(inferColumnType([1, 2, null], "postgresql")).toBe("INTEGER");
    expect(inferColumnType([1, 5_000_000_000], "mysql")).toBe("BIGINT");
    expect(inferColumnType([1.5], "sqlserver")).toBe("DECIMAL(19,4)");
    expect(inferColumnType(["2026-01-15"], "oracle")).toBe("DATE");
    expect(inferColumnType(["2026-01-15T09:30:00Z"], "sqlserver")).toBe("DATETIMEOFFSET");
    expect(inferColumnType(["hello"], "mysql")).toBe("VARCHAR(255)");
    expect(inferColumnType([true, false], "oracle")).toBe("NUMBER(1)");
  });
});

describe("checkSql", () => {
  const check = (sql: string, dialect: SqlCheckDialect = "postgresql") => {
    const result = checkSql(sql, { dialect });
    if (!result.ok) throw new Error(result.error);
    return result;
  };

  it("flags common performance problems in a slow search", () => {
    const { output } = check(
      "SELECT * FROM customers c, orders o WHERE LOWER(c.email) LIKE '%@example.com' AND c.id = o.customer_id ORDER BY o.created_at DESC OFFSET 50000 LIMIT 20",
    );
    for (const title of [
      "[Medium] SELECT *",
      "[Medium] Comma-separated tables in FROM",
      "[Medium] LIKE with a leading wildcard",
      "[Medium] Function applied to a column in WHERE",
      "[Medium] Large OFFSET (50000)",
    ]) {
      expect(output).toContain(title);
    }
    expect(output).not.toContain("[High]");
  });

  it("flags UPDATE and DELETE without WHERE as high risk", () => {
    expect(check("UPDATE accounts SET balance = 0").output).toContain("[High] UPDATE without WHERE");
    expect(check("delete from sessions").output).toContain("[High] DELETE without WHERE");
    expect(check("DELETE FROM sessions WHERE expires_at < now()").output).not.toContain("[High]");
  });

  it("flags joins without conditions but accepts CROSS JOIN", () => {
    expect(check("SELECT a.x FROM a JOIN b WHERE a.id = 1").output).toContain("[High] JOIN without ON");
    expect(check("SELECT a.x FROM a CROSS JOIN b").output).not.toContain("JOIN without ON");
    expect(check("SELECT a.x FROM a JOIN b ON b.a_id = a.id").output).not.toContain("JOIN without ON");
  });

  it("flags NOT IN subqueries, per-row subqueries and UNION", () => {
    const { output } = check(
      "SELECT p.id, (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS n FROM products p WHERE p.id NOT IN (SELECT product_id FROM discontinued) UNION SELECT id, 0 FROM archived",
    );
    expect(output).toContain("[Medium] NOT IN with a subquery");
    expect(output).toContain("[Medium] Subquery in the SELECT list");
    expect(output).toContain("[Info] UNION removes duplicates");
  });

  it("ignores keywords inside strings and comments", () => {
    const { output } = check("SELECT id FROM t WHERE note = 'DELETE FROM x' -- UPDATE y\n");
    expect(output).toContain("Statement 1: SELECT on t");
    expect(output).not.toContain("[High]");
    expect(maskSql("a = 'it''s'").masked).toBe("a = '?'");
  });

  it("checks each statement and long IN lists", () => {
    const list = Array.from({ length: 150 }, (_, i) => i).join(", ");
    const { output, message } = check(`INSERT INTO t VALUES (1); SELECT id FROM t WHERE id IN (${list});`);
    expect(output).toContain("Statement 1: INSERT");
    expect(output).toContain("[Medium] INSERT without a column list");
    expect(output).toContain("Statement 2: SELECT");
    expect(output).toContain("[Medium] IN list with 150 values");
    expect(message).toContain("Checked 2 statements");
  });

  it("explains how to read the plan, including that ANALYZE runs the query", () => {
    expect(check("SELECT 1").output).toContain("BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;");
    expect(check("SELECT 1", "oracle").output).toContain("DBMS_XPLAN.DISPLAY");
  });
});
