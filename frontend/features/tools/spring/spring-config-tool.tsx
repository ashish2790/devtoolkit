"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { convertSpringConfig, type SpringConfigOptions } from "./spring-config";

export const SPRING_CONFIG_EXAMPLES: readonly ToolExample<SpringConfigOptions>[] = [
  {
    id: "properties",
    label: "application.properties",
    input: [
      "# Server",
      "server.port=8080",
      "server.servlet.context-path=/api",
      "",
      "spring.datasource.url=jdbc:postgresql://localhost:5432/orders",
      "spring.datasource.username=orders",
      "spring.datasource.hikari.maximum-pool-size=10",
      "spring.jpa.open-in-view=false",
      "",
      "management.endpoints.web.exposure.include=health,info",
      "app.cors.allowed-origins[0]=https://example.com",
      "app.cors.allowed-origins[1]=https://admin.example.com",
      "logging.level.org.hibernate.SQL=debug",
      "feature.new-checkout=on",
    ].join("\n"),
    options: { direction: "properties-to-yaml" },
  },
  {
    id: "yaml-profiles",
    label: "application.yml with profiles",
    input: [
      "spring:",
      "  application:",
      "    name: orders-service",
      "server:",
      "  port: 8080",
      "---",
      "spring:",
      "  config:",
      "    activate:",
      "      on-profile: prod",
      "server:",
      "  port: 80",
      "app:",
      "  greeting: Grüß Gott",
    ].join("\n"),
    options: { direction: "yaml-to-properties" },
  },
];

const DIRECTIONS = [
  { value: "properties-to-yaml", label: ".properties → YAML" },
  { value: "yaml-to-properties", label: "YAML → .properties" },
] as const;

const DEFAULT_OPTIONS: SpringConfigOptions = { direction: "properties-to-yaml", escapeUnicode: true };
const toYaml = (o: SpringConfigOptions) => o.direction === "properties-to-yaml";

export default function SpringConfigTool() {
  return (
    <TextTransformTool
      inputLabel={(o) => (toYaml(o) ? "application.properties" : "application.yml")}
      outputLabel={(o) => (toYaml(o) ? "application.yml" : "application.properties")}
      actionLabel="Convert"
      inputPlaceholder={(o) => (toYaml(o) ? "server.port=8080" : "server:\n  port: 8080")}
      inputDescription="Values are quoted the way Spring's YAML parser (SnakeYAML, YAML 1.1) needs, so on, off, yes and no keep their meaning."
      examples={SPRING_CONFIG_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Convert"
            value={options.direction}
            options={DIRECTIONS}
            onChange={(direction) => setOptions({ ...options, direction })}
          />
          {!toYaml(options) && (
            <CheckboxOption
              label="Escape non-ASCII as \uXXXX"
              checked={options.escapeUnicode}
              onChange={(escapeUnicode) => setOptions({ ...options, escapeUnicode })}
            />
          )}
        </>
      )}
      swap={(o): SpringConfigOptions => ({ ...o, direction: toYaml(o) ? "yaml-to-properties" : "properties-to-yaml" })}
      transform={convertSpringConfig}
      download={(o) =>
        toYaml(o)
          ? { filename: "application.yml", mimeType: "application/yaml" }
          : { filename: "application.properties", mimeType: "text/plain" }
      }
    />
  );
}
