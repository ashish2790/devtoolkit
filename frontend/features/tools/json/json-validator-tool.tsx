"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import type { ToolExample } from "@/components/tool-shell/types";
import { validateJson } from "./json";

export const JSON_VALIDATOR_EXAMPLES: readonly ToolExample[] = [
  {
    id: "valid",
    label: "Valid order payload",
    input: '{\n  "orderId": "A-1001",\n  "items": [{ "sku": "KB-01", "qty": 2 }],\n  "paid": true\n}',
  },
  {
    id: "trailing-comma",
    label: "Invalid: trailing comma",
    input: '{\n  "orderId": "A-1001",\n  "paid": true,\n}',
  },
  {
    id: "single-quotes",
    label: "Invalid: single quotes",
    input: "{ 'orderId': 'A-1001' }",
  },
];

export default function JsonValidatorTool() {
  return (
    <TextTransformTool<Record<string, never>>
      inputLabel="JSON input"
      outputLabel="Validation result"
      actionLabel="Validate"
      inputPlaceholder='{"paste": "your JSON here"}'
      examples={JSON_VALIDATOR_EXAMPLES}
      defaultOptions={{}}
      transform={validateJson}
    />
  );
}
