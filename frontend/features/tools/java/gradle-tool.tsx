"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { toGradle, type GradleOptions } from "./dependencies";

export const GRADLE_EXAMPLES: readonly ToolExample<GradleOptions>[] = [
  {
    id: "maven-xml",
    label: "From Maven pom.xml",
    input: `<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <optional>true</optional>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-test</artifactId>
    <scope>test</scope>
</dependency>`,
  },
  {
    id: "coordinates",
    label: "Coordinates",
    input: ["com.fasterxml.jackson.datatype:jackson-datatype-jsr310", "io.micrometer:micrometer-registry-prometheus", "org.flywaydb:flyway-core:11.1.0"].join("\n"),
  },
  {
    id: "groovy",
    label: "Groovy DSL with a BOM",
    input: "org.springframework.cloud:spring-cloud-dependencies:2025.0.0",
    options: { dsl: "groovy", bom: true },
  },
];

const DSLS = [
  { value: "kotlin", label: "Kotlin DSL (build.gradle.kts)" },
  { value: "groovy", label: "Groovy DSL (build.gradle)" },
] as const;

const CONFIGURATIONS = [
  { value: "keep", label: "From input" },
  { value: "implementation", label: "implementation" },
  { value: "api", label: "api" },
  { value: "runtimeOnly", label: "runtimeOnly" },
  { value: "compileOnly", label: "compileOnly" },
  { value: "testImplementation", label: "testImplementation" },
  { value: "annotationProcessor", label: "annotationProcessor" },
] as const;

const DEFAULT_OPTIONS: GradleOptions = { dsl: "kotlin", configuration: "keep", bom: false };

export default function GradleTool() {
  return (
    <TextTransformTool
      inputLabel="Dependencies"
      outputLabel="Gradle dependencies"
      actionLabel="Build"
      inputPlaceholder={"group:artifact:version\nspring-boot-starter-web"}
      inputDescription="One per line: group:artifact[:version], a Spring Boot starter name, Maven XML or Gradle lines. Nothing is looked up online."
      examples={GRADLE_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption label="DSL" value={options.dsl} options={DSLS} onChange={(dsl) => setOptions({ ...options, dsl })} />
          <SelectOption
            label="Configuration"
            value={options.configuration}
            options={CONFIGURATIONS}
            onChange={(configuration) => setOptions({ ...options, configuration })}
          />
          <CheckboxOption label="Import as BOM" checked={options.bom} onChange={(bom) => setOptions({ ...options, bom })} />
        </>
      )}
      transform={toGradle}
      download={(o) => ({ filename: o.dsl === "kotlin" ? "dependencies.gradle.kts" : "dependencies.gradle", mimeType: "text/plain" })}
    />
  );
}
