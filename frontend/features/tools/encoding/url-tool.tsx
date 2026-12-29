"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { convertUrl, type UrlOptions } from "./url";

export const URL_EXAMPLES: readonly ToolExample<UrlOptions>[] = [
  {
    id: "query-value",
    label: "Encode a query value",
    input: "café & croissants / 50% off",
    options: { mode: "encode", scope: "component" },
  },
  {
    id: "full-url",
    label: "Encode a full URL",
    input: "https://example.com/search?q=spring boot&lang=en",
    options: { mode: "encode", scope: "uri" },
  },
  {
    id: "decode",
    label: "Decode an encoded URL",
    input: "https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dcaf%C3%A9%26page%3D2",
    options: { mode: "decode" },
  },
];

const MODES = [
  { value: "encode", label: "Encode" },
  { value: "decode", label: "Decode" },
] as const;

const SCOPES = [
  { value: "component", label: "Query value or path segment" },
  { value: "uri", label: "Full URL (keep :/?#&=)" },
] as const;

const DEFAULT_OPTIONS: UrlOptions = { mode: "encode", scope: "component", plusAsSpace: false };
const encoding = (o: UrlOptions) => o.mode === "encode";

export default function UrlTool() {
  return (
    <TextTransformTool
      inputLabel={(o) => (encoding(o) ? "Text to encode" : "Encoded text")}
      outputLabel={(o) => (encoding(o) ? "Encoded output" : "Decoded output")}
      actionLabel="Convert"
      inputPlaceholder={(o) => (encoding(o) ? "a value with spaces & symbols" : "a%20value%20with%20spaces")}
      examples={URL_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Mode"
            value={options.mode}
            options={MODES}
            onChange={(mode) => setOptions({ ...options, mode })}
          />
          {encoding(options) ? (
            <SelectOption
              label="Encode as"
              value={options.scope}
              options={SCOPES}
              onChange={(scope) => setOptions({ ...options, scope })}
            />
          ) : (
            <CheckboxOption
              label="Decode + as space (form data)"
              checked={options.plusAsSpace}
              onChange={(plusAsSpace) => setOptions({ ...options, plusAsSpace })}
            />
          )}
        </>
      )}
      swap={(o): UrlOptions => ({ ...o, mode: encoding(o) ? "decode" : "encode" })}
      transform={convertUrl}
    />
  );
}
