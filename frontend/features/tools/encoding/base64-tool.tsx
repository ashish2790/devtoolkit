"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { base64UrlEncodeText, bytesToBase64, utf8Encode } from "@/lib/base64";
import { convertBase64, type Base64Options } from "./base64";

export const BASE64_EXAMPLES: readonly ToolExample<Base64Options>[] = [
  { id: "text", label: "Encode text with emoji", input: "Hello, DevToolkit! 👋 Café", options: { mode: "encode" } },
  {
    id: "basic-auth",
    label: "Decode a Basic auth value",
    input: bytesToBase64(utf8Encode("devtoolkit:not-a-real-password")),
    options: { mode: "decode" },
  },
  {
    id: "url-safe",
    label: "Decode URL-safe Base64",
    input: base64UrlEncodeText('{"sub":"ada@example.com","role":"admin"}'),
    options: { mode: "decode" },
  },
];

const MODES = [
  { value: "encode", label: "Encode" },
  { value: "decode", label: "Decode" },
] as const;

const DEFAULT_OPTIONS: Base64Options = { mode: "encode", urlSafe: false };
const encoding = (o: Base64Options) => o.mode === "encode";

export default function Base64Tool() {
  return (
    <TextTransformTool
      inputLabel={(o) => (encoding(o) ? "Text to encode" : "Base64 to decode")}
      outputLabel={(o) => (encoding(o) ? "Base64 output" : "Decoded text")}
      actionLabel="Convert"
      inputPlaceholder={(o) => (encoding(o) ? "Hello, world" : "SGVsbG8sIHdvcmxk")}
      examples={BASE64_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Mode"
            value={options.mode}
            options={MODES}
            onChange={(mode) => setOptions({ ...options, mode })}
          />
          {encoding(options) && (
            <CheckboxOption
              label="URL-safe (- and _, no padding)"
              checked={options.urlSafe}
              onChange={(urlSafe) => setOptions({ ...options, urlSafe })}
            />
          )}
        </>
      )}
      swap={(o): Base64Options => ({ ...o, mode: encoding(o) ? "decode" : "encode" })}
      transform={convertBase64}
    />
  );
}
