"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { toMaven, type MavenOptions } from "./dependencies";

export const MAVEN_EXAMPLES: readonly ToolExample<MavenOptions>[] = [
  {
    id: "coordinates",
    label: "Coordinates and starters",
    input: ["spring-boot-starter-web", "spring-boot-starter-data-jpa", "org.postgresql:postgresql:42.7.4", "org.projectlombok:lombok:1.18.36"].join("\n"),
  },
  {
    id: "gradle",
    label: "From Gradle (Kotlin DSL)",
    input: [
      "dependencies {",
      '    implementation("org.springframework.boot:spring-boot-starter-validation")',
      '    runtimeOnly("org.postgresql:postgresql")',
      '    developmentOnly("org.springframework.boot:spring-boot-devtools")',
      '    testImplementation("org.testcontainers:postgresql:1.20.4")',
      "}",
    ].join("\n"),
  },
  {
    id: "bom",
    label: "Import a BOM",
    input: "org.springframework.cloud:spring-cloud-dependencies:2025.0.0",
    options: { bom: true },
  },
];

const SCOPES = [
  { value: "keep", label: "From input" },
  { value: "compile", label: "compile" },
  { value: "runtime", label: "runtime" },
  { value: "provided", label: "provided" },
  { value: "test", label: "test" },
] as const;

const DEFAULT_OPTIONS: MavenOptions = { scope: "keep", bom: false };

export default function MavenTool() {
  return (
    <TextTransformTool
      inputLabel="Dependencies"
      outputLabel="Maven pom.xml snippet"
      actionLabel="Build"
      inputPlaceholder={"group:artifact:version\nspring-boot-starter-web"}
      inputDescription="One per line: group:artifact[:version], a Spring Boot starter name, Gradle lines or Maven XML. Nothing is looked up online."
      examples={MAVEN_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Scope"
            value={options.scope}
            options={SCOPES}
            onChange={(scope) => setOptions({ ...options, scope })}
          />
          <CheckboxOption label="Import as BOM" checked={options.bom} onChange={(bom) => setOptions({ ...options, bom })} />
        </>
      )}
      transform={toMaven}
      download={{ filename: "dependencies.xml", mimeType: "application/xml" }}
    />
  );
}
