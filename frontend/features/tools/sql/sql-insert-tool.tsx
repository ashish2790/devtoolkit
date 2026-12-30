"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption, TextOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { generateInserts, type SqlInsertOptions } from "./sql-insert";

export const SQL_INSERT_EXAMPLES: readonly ToolExample<SqlInsertOptions>[] = [
  {
    id: "json",
    label: "JSON array of customers",
    input: JSON.stringify(
      [
        { id: 1, email: "ada@example.com", name: "Ada Lovelace", active: true, created_at: "2026-01-15T09:30:00Z" },
        { id: 2, email: "grace@example.com", name: "Grace O'Hopper", active: false, created_at: "2026-01-16T10:00:00Z" },
      ],
      null,
      2,
    ),
    options: { table: "customers" },
  },
  {
    id: "csv",
    label: "CSV products",
    input: "sku,name,price,stock\nKB-01,Mechanical keyboard,89.90,12\nMS-02,\"Mouse, wireless\",24.50,\n007-X,Spy cable,4.99,100",
    options: { table: "catalog.products", createTable: true },
  },
];

const DIALECTS = [
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL / MariaDB" },
  { value: "sqlserver", label: "SQL Server" },
  { value: "sqlite", label: "SQLite" },
  { value: "oracle", label: "Oracle" },
] as const;

const BATCHES = [
  { value: "1", label: "1 row" },
  { value: "100", label: "100 rows" },
  { value: "1000", label: "1000 rows" },
] as const;

const DEFAULT_OPTIONS: SqlInsertOptions = { table: "my_table", dialect: "postgresql", rowsPerStatement: "100", createTable: false };

export default function SqlInsertTool() {
  return (
    <TextTransformTool
      inputLabel="JSON or CSV"
      outputLabel="SQL statements"
      actionLabel="Generate"
      inputPlaceholder={'[{"id": 1, "name": "Ada"}]\nor\nid,name\n1,Ada'}
      inputDescription="Paste a JSON array of objects or CSV with a header row. Values are escaped for the chosen database. Nothing is executed."
      examples={SQL_INSERT_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <TextOption label="Table" value={options.table} placeholder="schema.table" onChange={(table) => setOptions({ ...options, table })} />
          <SelectOption label="Database" value={options.dialect} options={DIALECTS} onChange={(dialect) => setOptions({ ...options, dialect })} />
          <SelectOption
            label="Rows per INSERT"
            value={options.rowsPerStatement}
            options={BATCHES}
            onChange={(rowsPerStatement) => setOptions({ ...options, rowsPerStatement })}
          />
          <CheckboxOption
            label="CREATE TABLE"
            checked={options.createTable}
            onChange={(createTable) => setOptions({ ...options, createTable })}
          />
        </>
      )}
      transform={generateInserts}
      download={{ filename: "inserts.sql", mimeType: "application/sql" }}
    />
  );
}
