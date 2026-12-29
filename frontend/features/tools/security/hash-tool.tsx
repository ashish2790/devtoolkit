"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { hashText, type HashOptions } from "./hash";

export const HASH_EXAMPLES: readonly ToolExample[] = [
  { id: "abc", label: 'Test vector "abc"', input: "abc" },
  { id: "json", label: "JSON payload", input: '{"orderId":"A-1001","amount":49.9}' },
];

const ALGORITHMS = [
  { value: "all", label: "All" },
  { value: "SHA-256", label: "SHA-256" },
  { value: "SHA-384", label: "SHA-384" },
  { value: "SHA-512", label: "SHA-512" },
  { value: "SHA-1", label: "SHA-1 (legacy)" },
] as const;

const ENCODINGS = [
  { value: "hex", label: "Hex" },
  { value: "base64", label: "Base64" },
] as const;

const DEFAULT_OPTIONS: HashOptions = { algorithm: "all", encoding: "hex" };

export default function HashGeneratorTool() {
  return (
    <TextTransformTool
      inputLabel="Text to hash"
      outputLabel="Hash"
      actionLabel="Hash"
      inputPlaceholder="Text is hashed exactly as typed"
      inputDescription="Hashed exactly as typed, including spaces and line breaks. SHA-1 is not collision-resistant; prefer SHA-256."
      examples={HASH_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Algorithm"
            value={options.algorithm}
            options={ALGORITHMS}
            onChange={(algorithm) => setOptions({ ...options, algorithm })}
          />
          <SelectOption
            label="Output"
            value={options.encoding}
            options={ENCODINGS}
            onChange={(encoding) => setOptions({ ...options, encoding })}
          />
        </>
      )}
      transform={(input, options) => hashText(input, options)}
    />
  );
}
