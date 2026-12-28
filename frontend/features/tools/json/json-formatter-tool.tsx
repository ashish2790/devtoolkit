"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { formatJson, type JsonFormatOptions, type JsonIndent } from "./json";

export const JSON_FORMATTER_EXAMPLES: readonly ToolExample[] = [
  {
    id: "api-response",
    label: "API response",
    input:
      '{"id":1042,"status":"active","user":{"name":"Ada Lovelace","email":"ada@example.com","roles":["admin","editor"]},"createdAt":"2026-01-15T09:30:00Z"}',
  },
  {
    id: "spring-config",
    label: "Nested configuration",
    input:
      '{"server":{"port":8080,"servlet":{"context-path":"/api"}},"spring":{"datasource":{"url":"jdbc:postgresql://localhost:5432/app","hikari":{"maximum-pool-size":10}}}}',
  },
  {
    id: "invalid",
    label: "Invalid JSON (missing comma)",
    input: '{\n  "name": "DevToolkit"\n  "version": 1\n}',
  },
];

const INDENTS = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
  { value: "tab", label: "Tab" },
] as const satisfies readonly { value: JsonIndent; label: string }[];

const DEFAULT_OPTIONS: JsonFormatOptions = { indent: "2", sortKeys: false };

export default function JsonFormatterTool() {
  return (
    <TextTransformTool
      inputLabel="JSON input"
      outputLabel="Formatted JSON"
      actionLabel="Format"
      inputPlaceholder='{"paste": "your JSON here"}'
      examples={JSON_FORMATTER_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Indent"
            value={options.indent}
            options={INDENTS}
            onChange={(indent) => setOptions({ ...options, indent })}
          />
          <CheckboxOption
            label="Sort keys"
            checked={options.sortKeys}
            onChange={(sortKeys) => setOptions({ ...options, sortKeys })}
          />
        </>
      )}
      transform={formatJson}
      download={{ filename: "formatted.json", mimeType: "application/json" }}
    />
  );
}
