"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import type { ToolExample } from "@/components/tool-shell/types";
import { minifyJson } from "./json";

export const JSON_MINIFIER_EXAMPLES: readonly ToolExample[] = [
  {
    id: "pretty",
    label: "Formatted API response",
    input:
      '{\n  "id": 1042,\n  "status": "active",\n  "user": {\n    "name": "Ada Lovelace",\n    "roles": [\n      "admin",\n      "editor"\n    ]\n  }\n}',
  },
  {
    id: "large-id",
    label: "Large numeric ID (precision warning)",
    input: '{\n  "tweetId": 1234567890123456789,\n  "text": "hello"\n}',
  },
];

export default function JsonMinifierTool() {
  return (
    <TextTransformTool<Record<string, never>>
      inputLabel="JSON input"
      outputLabel="Minified JSON"
      actionLabel="Minify"
      inputPlaceholder='{"paste": "your JSON here"}'
      examples={JSON_MINIFIER_EXAMPLES}
      defaultOptions={{}}
      transform={minifyJson}
      download={{ filename: "minified.json", mimeType: "application/json" }}
    />
  );
}
