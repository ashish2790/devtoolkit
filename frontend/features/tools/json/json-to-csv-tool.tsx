"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { jsonToCsv, type JsonToCsvOptions } from "./csv";

export const JSON_TO_CSV_EXAMPLES: readonly ToolExample[] = [
  {
    id: "users",
    label: "Array of users",
    input:
      '[\n  { "id": 1, "name": "Ada Lovelace", "email": "ada@example.com" },\n  { "id": 2, "name": "Grace Hopper", "email": "grace@example.com", "team": "Compilers" }\n]',
  },
  {
    id: "nested",
    label: "Nested objects",
    input:
      '[\n  { "id": 1, "customer": { "name": "Ada", "address": { "city": "London" } }, "tags": ["vip"] },\n  { "id": 2, "customer": { "name": "Grace", "address": { "city": "New York" } }, "tags": [] }\n]',
  },
];

const DELIMITERS = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
] as const;

const DEFAULT_OPTIONS: JsonToCsvOptions = { delimiter: ",", flatten: true, escapeFormulas: true };

export default function JsonToCsvTool() {
  return (
    <TextTransformTool
      inputLabel="JSON input"
      outputLabel="CSV output"
      actionLabel="Convert"
      inputPlaceholder='[{"id": 1, "name": "Ada"}]'
      examples={JSON_TO_CSV_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Delimiter"
            value={options.delimiter}
            options={DELIMITERS}
            onChange={(delimiter) => setOptions({ ...options, delimiter })}
          />
          <CheckboxOption
            label="Flatten nested objects"
            checked={options.flatten}
            onChange={(flatten) => setOptions({ ...options, flatten })}
          />
          <CheckboxOption
            label="Escape spreadsheet formulas"
            checked={options.escapeFormulas}
            onChange={(escapeFormulas) => setOptions({ ...options, escapeFormulas })}
          />
        </>
      )}
      transform={jsonToCsv}
      download={{ filename: "data.csv", mimeType: "text/csv" }}
    />
  );
}
