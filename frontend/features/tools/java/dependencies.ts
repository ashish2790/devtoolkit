import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";

export type MavenScope = "compile" | "runtime" | "provided" | "test" | "system" | "import";

export type Dependency = {
  group: string;
  artifact: string;
  version?: string;
  classifier?: string;
  /** Maven <type> or Gradle @extension. */
  type?: string;
  scope?: MavenScope;
  /** Gradle configuration, when the input was Gradle. */
  configuration?: string;
  optional?: boolean;
  bom?: boolean;
};

export type MavenOptions = { scope: "keep" | "compile" | "runtime" | "provided" | "test"; bom: boolean };
export type GradleOptions = {
  dsl: "kotlin" | "groovy";
  configuration: "keep" | "implementation" | "api" | "runtimeOnly" | "compileOnly" | "testImplementation" | "annotationProcessor";
  bom: boolean;
};

const ID = /^[A-Za-z0-9_.-]+$/;
const VERSION = /^[A-Za-z0-9_.+${}[\]()-]+$/;

const CONFIG_TO_SCOPE: Record<string, MavenScope> = {
  implementation: "compile",
  api: "compile",
  compile: "compile",
  runtimeOnly: "runtime",
  runtime: "runtime",
  developmentOnly: "runtime",
  compileOnly: "provided",
  annotationProcessor: "provided",
  kapt: "provided",
  testImplementation: "test",
  testRuntimeOnly: "test",
  testCompileOnly: "test",
  testAnnotationProcessor: "test",
};

const SCOPE_TO_CONFIG: Record<string, string> = {
  compile: "implementation",
  runtime: "runtimeOnly",
  provided: "compileOnly",
  test: "testImplementation",
  system: "compileOnly",
  import: "implementation",
};

function fromCoordinates(coords: string): Dependency | null {
  const [main, ext] = coords.trim().split("@");
  const [group, artifact, version, classifier] = main.split(":");
  if (!group || !artifact || !ID.test(group) || !ID.test(artifact)) return null;
  if (version && !VERSION.test(version)) return null;
  return { group, artifact, version: version || undefined, classifier: classifier || undefined, type: ext || undefined };
}

function xmlTag(block: string, tag: string): string | undefined {
  return new RegExp(`<${tag}>\\s*([^<]*?)\\s*</${tag}>`).exec(block)?.[1];
}

/**
 * Accepts Maven <dependency> XML, Gradle (Kotlin or Groovy, string or map notation),
 * plain group:artifact:version coordinates, or bare Spring Boot starter names.
 */
export function parseDependencies(input: string): { deps: Dependency[]; skipped: number } {
  const deps: Dependency[] = [];
  let skipped = 0;

  if (/<(dependency|groupId)>/.test(input)) {
    const blocks = [...input.matchAll(/<dependency>([\s\S]*?)<\/dependency>/g)].map((m) => m[1]);
    for (const block of blocks.length ? blocks : [input]) {
      const group = xmlTag(block, "groupId");
      const artifact = xmlTag(block, "artifactId");
      if (!group || !artifact) {
        skipped++;
        continue;
      }
      const scope = xmlTag(block, "scope") as MavenScope | undefined;
      const type = xmlTag(block, "type");
      deps.push({
        group,
        artifact,
        version: xmlTag(block, "version"),
        classifier: xmlTag(block, "classifier"),
        type: type && type !== "jar" ? type : undefined,
        scope,
        optional: xmlTag(block, "optional") === "true",
        bom: type === "pom" && scope === "import",
      });
    }
    return { deps, skipped };
  }

  for (const raw of input.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (!line || /^(dependencies|dependencyManagement)\s*\{$|^\}$/.test(line)) continue;

    const stringNotation = /^(\w+)\s*\(?\s*(?:(platform|enforcedPlatform)\s*\(\s*)?["']([^"']+)["']/.exec(line);
    if (stringNotation) {
      const dep = fromCoordinates(stringNotation[3]);
      if (dep) {
        deps.push({ ...dep, configuration: stringNotation[1], bom: Boolean(stringNotation[2]) });
        continue;
      }
    }

    const mapNotation =
      /^(\w+)?\s*\(?\s*group\s*[:=]\s*["']([^"']+)["']\s*,\s*name\s*[:=]\s*["']([^"']+)["'](?:\s*,\s*version\s*[:=]\s*["']([^"']+)["'])?/.exec(line);
    if (mapNotation) {
      deps.push({ group: mapNotation[2], artifact: mapNotation[3], version: mapNotation[4], configuration: mapNotation[1] });
      continue;
    }

    const starter = /^(spring-boot-starter[\w-]*)$/.exec(line);
    if (starter) {
      deps.push({ group: "org.springframework.boot", artifact: starter[1] });
      continue;
    }

    const coords = fromCoordinates(line);
    if (coords) {
      deps.push(coords);
      continue;
    }
    skipped++;
  }
  return { deps, skipped };
}

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const isLombok = (d: Dependency) => d.group === "org.projectlombok" && d.artifact === "lombok";

function effectiveScope(dep: Dependency): MavenScope {
  return dep.scope ?? (dep.configuration ? CONFIG_TO_SCOPE[dep.configuration] : undefined) ?? "compile";
}

function noteFor(deps: Dependency[]): string[] {
  const notes: string[] = [];
  if (deps.some((d) => !d.version && !d.bom)) {
    notes.push("Dependencies without a version need it from Spring Boot's dependency management or a BOM.");
  }
  return notes;
}

const ACCEPTED =
  "Paste Maven <dependency> XML, Gradle lines like implementation(\"group:artifact:version\"), or coordinates like org.postgresql:postgresql:42.7.4.";

function summary(count: number, skipped: number, notes: string[]): string {
  let message = `Converted ${plural(count, "dependency", "dependencies")}.`;
  if (skipped) message += ` ${plural(skipped, "line")} could not be read and ${skipped === 1 ? "was" : "were"} skipped.`;
  return [message, ...notes].join(" ");
}

export function toMaven(input: string, { scope, bom }: MavenOptions): ToolResult {
  const { deps, skipped } = parseDependencies(input);
  if (!deps.length) return { ok: false, error: `No dependencies were found. ${ACCEPTED}` };
  const notes = noteFor(deps);

  const blocks = deps.map((dep) => {
    const asBom = bom || dep.bom;
    let s: MavenScope = asBom ? "import" : scope === "keep" ? effectiveScope(dep) : scope;
    let optional = dep.optional;
    if (!asBom && scope === "keep" && dep.configuration === "developmentOnly") optional = true;
    if (!asBom && isLombok(dep) && scope === "keep") {
      s = "provided";
      if (!notes.some((n) => n.includes("Lombok"))) {
        notes.push("Lombok uses provided scope. On JDK 23+ also list it under maven-compiler-plugin <annotationProcessorPaths>, because annotation processing is no longer automatic.");
      }
    }
    const lines = [
      "<dependency>",
      `    <groupId>${escapeXml(dep.group)}</groupId>`,
      `    <artifactId>${escapeXml(dep.artifact)}</artifactId>`,
    ];
    if (dep.version) lines.push(`    <version>${escapeXml(dep.version)}</version>`);
    if (dep.classifier) lines.push(`    <classifier>${escapeXml(dep.classifier)}</classifier>`);
    if (asBom) lines.push("    <type>pom</type>");
    else if (dep.type) lines.push(`    <type>${escapeXml(dep.type)}</type>`);
    if (s !== "compile") lines.push(`    <scope>${s}</scope>`);
    if (optional) lines.push("    <optional>true</optional>");
    lines.push("</dependency>");
    return { bom: asBom, text: lines.join("\n") };
  });

  const regular = blocks.filter((b) => !b.bom).map((b) => b.text);
  const boms = blocks.filter((b) => b.bom).map((b) => b.text);
  const sections: string[] = [];
  if (boms.length) {
    const indented = boms.map((b) => b.replace(/^/gm, "        ")).join("\n");
    sections.push(`<dependencyManagement>\n    <dependencies>\n${indented}\n    </dependencies>\n</dependencyManagement>`);
    notes.push("BOMs are imported in <dependencyManagement>, so the dependencies they manage can omit versions.");
  }
  if (regular.length) sections.push(regular.join("\n"));

  return { ok: true, output: sections.join("\n\n"), message: summary(deps.length, skipped, notes) };
}

export function toGradle(input: string, { dsl, configuration, bom }: GradleOptions): ToolResult {
  const { deps, skipped } = parseDependencies(input);
  if (!deps.length) return { ok: false, error: `No dependencies were found. ${ACCEPTED}` };
  const notes = noteFor(deps);
  const kotlin = dsl === "kotlin";
  const q = kotlin ? '"' : "'";

  const lines: string[] = [];
  for (const dep of deps) {
    const asBom = bom || dep.bom;
    const coords =
      [dep.group, dep.artifact, dep.version, dep.classifier].filter(Boolean).join(":") +
      (dep.type && !asBom && dep.type !== "pom" ? `@${dep.type}` : "");
    const quoted = `${q}${coords}${q}`;
    const notation = asBom ? `platform(${quoted})` : quoted;

    let configs: string[];
    if (configuration !== "keep") configs = [configuration];
    else if (dep.configuration) configs = [dep.configuration];
    else configs = [SCOPE_TO_CONFIG[effectiveScope(dep)] ?? "implementation"];

    if (isLombok(dep) && (configuration === "keep" || configuration === "compileOnly") && !asBom) {
      configs = ["compileOnly", "annotationProcessor"];
      if (!notes.some((n) => n.includes("Lombok"))) notes.push("Lombok needs both compileOnly and annotationProcessor.");
    }
    if (dep.optional && configuration === "keep" && dep.artifact === "spring-boot-devtools") configs = ["developmentOnly"];

    for (const config of configs) lines.push(kotlin ? `${config}(${notation})` : `${config} ${notation}`);
  }

  return { ok: true, output: lines.join("\n"), message: summary(deps.length, skipped, notes) };
}
