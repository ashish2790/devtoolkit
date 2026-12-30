import { describe, expect, it } from "vitest";
import { parseDependencies, toGradle, toMaven, type GradleOptions, type MavenOptions } from "@/features/tools/java/dependencies";

const maven = (input: string, options: Partial<MavenOptions> = {}) => toMaven(input, { scope: "keep", bom: false, ...options });
const gradle = (input: string, options: Partial<GradleOptions> = {}) =>
  toGradle(input, { dsl: "kotlin", configuration: "keep", bom: false, ...options });

function out(result: ReturnType<typeof toMaven>) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe("parseDependencies", () => {
  it("reads coordinates, starters, Gradle string and map notation", () => {
    const { deps, skipped } = parseDependencies(
      [
        "plugins {",
        "    id 'java'",
        "}",
        "spring-boot-starter-web",
        "org.postgresql:postgresql:42.7.4",
        'testImplementation("org.testcontainers:postgresql:1.20.4")',
        "implementation group: 'com.google.guava', name: 'guava', version: '33.3.1-jre'",
        "io.netty:netty-transport-native-epoll:4.1.115.Final:linux-x86_64",
      ].join("\n"),
    );
    expect(deps.map((d) => [d.group, d.artifact, d.version, d.configuration, d.classifier])).toEqual([
      ["org.springframework.boot", "spring-boot-starter-web", undefined, undefined, undefined],
      ["org.postgresql", "postgresql", "42.7.4", undefined, undefined],
      ["org.testcontainers", "postgresql", "1.20.4", "testImplementation", undefined],
      ["com.google.guava", "guava", "33.3.1-jre", "implementation", undefined],
      ["io.netty", "netty-transport-native-epoll", "4.1.115.Final", undefined, "linux-x86_64"],
    ]);
    expect(skipped).toBe(2); // "plugins {" and "id 'java'"
  });

  it("reads Maven XML including scope, optional and BOM imports", () => {
    const { deps } = parseDependencies(`
      <dependency><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><optional>true</optional></dependency>
      <dependency><groupId>org.springframework.cloud</groupId><artifactId>spring-cloud-dependencies</artifactId>
        <version>2025.0.0</version><type>pom</type><scope>import</scope></dependency>`);
    expect(deps[0]).toMatchObject({ artifact: "lombok", optional: true });
    expect(deps[1]).toMatchObject({ artifact: "spring-cloud-dependencies", bom: true, scope: "import" });
  });
});

describe("toMaven", () => {
  it("builds dependency blocks and maps Gradle configurations to scopes", () => {
    const result = out(
      maven(
        [
          'implementation("org.springframework.boot:spring-boot-starter-validation")',
          'runtimeOnly("org.postgresql:postgresql")',
          'developmentOnly("org.springframework.boot:spring-boot-devtools")',
          'testImplementation("org.testcontainers:postgresql:1.20.4")',
        ].join("\n"),
      ),
    );
    expect(result.output).toContain(
      "<dependency>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-validation</artifactId>\n</dependency>",
    );
    expect(result.output).toContain("    <artifactId>postgresql</artifactId>\n    <scope>runtime</scope>");
    expect(result.output).toContain("    <artifactId>spring-boot-devtools</artifactId>\n    <scope>runtime</scope>\n    <optional>true</optional>");
    expect(result.output).toContain("    <version>1.20.4</version>\n    <scope>test</scope>");
    expect(result.message).toContain("Converted 4 dependencies.");
    expect(result.message).toContain("without a version");
  });

  it("uses provided scope for Lombok and explains JDK 23+ annotation processing", () => {
    const result = out(maven("org.projectlombok:lombok:1.18.36"));
    expect(result.output).toContain("<scope>provided</scope>");
    expect(result.message).toContain("annotationProcessorPaths");
  });

  it("imports BOMs in dependencyManagement", () => {
    expect(out(maven("org.springframework.cloud:spring-cloud-dependencies:2025.0.0", { bom: true })).output).toBe(
      [
        "<dependencyManagement>",
        "    <dependencies>",
        "        <dependency>",
        "            <groupId>org.springframework.cloud</groupId>",
        "            <artifactId>spring-cloud-dependencies</artifactId>",
        "            <version>2025.0.0</version>",
        "            <type>pom</type>",
        "            <scope>import</scope>",
        "        </dependency>",
        "    </dependencies>",
        "</dependencyManagement>",
      ].join("\n"),
    );
  });

  it("applies a chosen scope and keeps classifiers", () => {
    const result = out(maven("io.netty:netty-transport-native-epoll:4.1.115.Final:linux-x86_64", { scope: "runtime" }));
    expect(result.output).toContain("<classifier>linux-x86_64</classifier>\n    <scope>runtime</scope>");
  });

  it("explains input without dependencies", () => {
    const result = maven("hello world");
    expect(!result.ok && result.error).toMatch(/No dependencies were found/);
  });
});

describe("toGradle", () => {
  const pom = `
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>
    <dependency><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><optional>true</optional></dependency>
    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-test</artifactId><scope>test</scope></dependency>`;

  it("converts Maven XML to Kotlin DSL, with Lombok on both compileOnly and annotationProcessor", () => {
    expect(out(gradle(pom)).output.split("\n")).toEqual([
      'implementation("org.springframework.boot:spring-boot-starter-web")',
      'compileOnly("org.projectlombok:lombok")',
      'annotationProcessor("org.projectlombok:lombok")',
      'testImplementation("org.springframework.boot:spring-boot-starter-test")',
    ]);
  });

  it("writes Groovy DSL and platform BOMs", () => {
    expect(out(gradle("org.springframework.cloud:spring-cloud-dependencies:2025.0.0", { dsl: "groovy", bom: true })).output).toBe(
      "implementation platform('org.springframework.cloud:spring-cloud-dependencies:2025.0.0')",
    );
  });

  it("applies a chosen configuration", () => {
    expect(out(gradle("org.mockito:mockito-core:5.14.2", { configuration: "testImplementation" })).output).toBe(
      'testImplementation("org.mockito:mockito-core:5.14.2")',
    );
  });
});
