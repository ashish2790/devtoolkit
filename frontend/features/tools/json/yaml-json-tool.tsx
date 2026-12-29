"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { convertYamlJson, type YamlJsonOptions } from "./yaml";

export const YAML_JSON_EXAMPLES: readonly ToolExample[] = [
  {
    id: "kubernetes",
    label: "Kubernetes deployment (YAML)",
    input: [
      "apiVersion: apps/v1",
      "kind: Deployment",
      "metadata:",
      "  name: orders-service",
      "spec:",
      "  replicas: 3",
      "  template:",
      "    spec:",
      "      containers:",
      "        - name: orders",
      "          image: registry.example.com/orders:1.4.2",
      "          ports:",
      "            - containerPort: 8080",
      "",
    ].join("\n"),
  },
  {
    id: "github-actions",
    label: "GitHub Actions workflow (YAML)",
    input: [
      "name: CI",
      "on: [push, pull_request]",
      "jobs:",
      "  build:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - run: ./mvnw -B verify",
      "",
    ].join("\n"),
  },
];

const DIRECTIONS = [
  { value: "yaml-to-json", label: "YAML → JSON" },
  { value: "json-to-yaml", label: "JSON → YAML" },
] as const;

const DEFAULT_OPTIONS: YamlJsonOptions = { direction: "yaml-to-json" };
const isYamlInput = (o: YamlJsonOptions) => o.direction === "yaml-to-json";

export default function YamlJsonTool() {
  return (
    <TextTransformTool
      inputLabel={(o) => (isYamlInput(o) ? "YAML input" : "JSON input")}
      outputLabel={(o) => (isYamlInput(o) ? "JSON output" : "YAML output")}
      actionLabel="Convert"
      inputPlaceholder={(o) => (isYamlInput(o) ? "key: value" : '{"key": "value"}')}
      examples={YAML_JSON_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <SelectOption
          label="Convert"
          value={options.direction}
          options={DIRECTIONS}
          onChange={(direction) => setOptions({ ...options, direction })}
        />
      )}
      swap={(o): YamlJsonOptions => ({ direction: isYamlInput(o) ? "json-to-yaml" : "yaml-to-json" })}
      transform={convertYamlJson}
      download={(o) =>
        isYamlInput(o)
          ? { filename: "converted.json", mimeType: "application/json" }
          : { filename: "converted.yaml", mimeType: "application/yaml" }
      }
    />
  );
}
