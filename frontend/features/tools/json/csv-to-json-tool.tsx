"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { csvToJson, type CsvToJsonOptions } from "./csv";

export const CSV_TO_JSON_EXAMPLES: readonly ToolExample[] = [
  {
    id: "users",
    label: "Users with a header row",
    input: 'id,name,email,active\n1,Ada Lovelace,ada@example.com,true\n2,"Hopper, Grace",grace@example.com,false',
  },
  {
    id: "semicolon",
    label: "Semicolon-separated (European Excel)",
    input: "product;price;currency\nKeyboard;49,90;EUR\nMouse;19,90;EUR",
  },
];

const DELIMITERS = [
  { value: "auto", label: "Detect" },
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
] as const;

const DEFAULT_OPTIONS: CsvToJsonOptions = { delimiter: "auto", header: true, dynamicTyping: true };

export default function CsvToJsonTool() {
  return (
    <TextTransformTool
      inputLabel="CSV input"
      outputLabel="JSON output"
      actionLabel="Convert"
      inputPlaceholder={"id,name\n1,Ada"}
      examples={CSV_TO_JSON_EXAMPLES}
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
            label="First row is a header"
            checked={options.header}
            onChange={(header) => setOptions({ ...options, header })}
          />
          <CheckboxOption
            label="Convert numbers and booleans"
            checked={options.dynamicTyping}
            onChange={(dynamicTyping) => setOptions({ ...options, dynamicTyping })}
          />
        </>
      )}
      transform={csvToJson}
      download={{ filename: "data.json", mimeType: "application/json" }}
    />
  );
}
