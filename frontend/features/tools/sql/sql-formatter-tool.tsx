"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { formatSql, type SqlFormatOptions } from "./sql-format";

export const SQL_FORMATTER_EXAMPLES: readonly ToolExample<SqlFormatOptions>[] = [
  {
    id: "report",
    label: "Reporting query with a CTE",
    input:
      "with recent as (select customer_id, count(*) as orders, sum(total) as revenue from orders where created_at >= now() - interval '30 days' group by customer_id) select c.id, c.email, r.orders, r.revenue from customers c join recent r on r.customer_id = c.id where r.revenue > 1000 order by r.revenue desc limit 20;",
    options: { dialect: "postgresql" },
  },
  {
    id: "mysql-upsert",
    label: "MySQL upsert",
    input:
      "insert into inventory (sku, quantity, updated_at) values ('KB-01', 5, now()) on duplicate key update quantity = quantity + values(quantity), updated_at = now();",
    options: { dialect: "mysql" },
  },
  {
    id: "tsql",
    label: "SQL Server TOP and window function",
    input:
      "select top 10 OrderId, CustomerId, Total, row_number() over (partition by CustomerId order by Total desc) as rn from dbo.Orders where Status = 'PAID'",
    options: { dialect: "transactsql" },
  },
];

const DIALECTS = [
  { value: "sql", label: "Standard SQL" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mariadb", label: "MariaDB" },
  { value: "plsql", label: "Oracle PL/SQL" },
  { value: "transactsql", label: "SQL Server (T-SQL)" },
  { value: "sqlite", label: "SQLite" },
  { value: "bigquery", label: "BigQuery" },
  { value: "snowflake", label: "Snowflake" },
] as const;

const CASES = [
  { value: "upper", label: "UPPER" },
  { value: "lower", label: "lower" },
  { value: "preserve", label: "Keep as typed" },
] as const;

const INDENTS = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
] as const;

const DEFAULT_OPTIONS: SqlFormatOptions = { dialect: "postgresql", keywordCase: "upper", indent: "2" };

export default function SqlFormatterTool() {
  return (
    <TextTransformTool
      inputLabel="SQL"
      outputLabel="Formatted SQL"
      actionLabel="Format"
      inputPlaceholder="select * from orders where id = 1"
      inputDescription="SQL is treated as text: it is formatted in your browser and never executed."
      examples={SQL_FORMATTER_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption label="Dialect" value={options.dialect} options={DIALECTS} onChange={(dialect) => setOptions({ ...options, dialect })} />
          <SelectOption
            label="Keywords"
            value={options.keywordCase}
            options={CASES}
            onChange={(keywordCase) => setOptions({ ...options, keywordCase })}
          />
          <SelectOption label="Indent" value={options.indent} options={INDENTS} onChange={(indent) => setOptions({ ...options, indent })} />
        </>
      )}
      transform={formatSql}
      download={{ filename: "query.sql", mimeType: "application/sql" }}
      maxInputLength={500_000}
    />
  );
}
