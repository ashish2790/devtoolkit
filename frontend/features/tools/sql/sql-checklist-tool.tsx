"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { checkSql, type SqlChecklistOptions } from "./sql-checklist";

export const SQL_CHECKLIST_EXAMPLES: readonly ToolExample<SqlChecklistOptions>[] = [
  {
    id: "slow-search",
    label: "Slow customer search",
    input:
      "SELECT * FROM customers c, orders o\nWHERE LOWER(c.email) LIKE '%@example.com'\n  AND c.id = o.customer_id\nORDER BY o.created_at DESC\nOFFSET 50000 LIMIT 20;",
  },
  {
    id: "dangerous",
    label: "UPDATE without WHERE",
    input: "UPDATE accounts SET balance = 0;",
  },
  {
    id: "subqueries",
    label: "NOT IN and per-row subquery",
    input:
      "SELECT p.id, p.name,\n       (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS review_count\nFROM products p\nWHERE p.id NOT IN (SELECT product_id FROM discontinued)\nUNION\nSELECT id, name, 0 FROM archived_products;",
  },
];

const DIALECTS = [
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "sqlserver", label: "SQL Server" },
  { value: "oracle", label: "Oracle" },
  { value: "generic", label: "Other" },
] as const;

const DEFAULT_OPTIONS: SqlChecklistOptions = { dialect: "postgresql" };

export default function SqlChecklistTool() {
  return (
    <TextTransformTool
      inputLabel="SQL query"
      outputLabel="Checklist"
      actionLabel="Check"
      inputPlaceholder="SELECT ... FROM ... WHERE ..."
      inputDescription="Reviews the query text for common performance and safety problems. The query is never executed."
      examples={SQL_CHECKLIST_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <SelectOption label="Database" value={options.dialect} options={DIALECTS} onChange={(dialect) => setOptions({ ...options, dialect })} />
      )}
      transform={checkSql}
    />
  );
}
