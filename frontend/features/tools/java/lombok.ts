import type { ToolResult } from "@/components/tool-shell/types";
import { annotationName, parseJavaTypes, stripComments, type JavaField, type JavaMember } from "./java-source";

export type LombokPreset = "data" | "value" | "getter-setter" | "entity";
export type LombokOptions = {
  preset: LombokPreset;
  builder: boolean;
  noArgs: boolean;
  allArgs: boolean;
};

const PRESET_ANNOTATIONS: Record<LombokPreset, string[]> = {
  data: ["Data"],
  value: ["Value"],
  "getter-setter": ["Getter", "Setter"],
  entity: ["Getter", "Setter"],
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Getters, setters, constructors, equals, hashCode and toString that Lombok can generate. */
function isBoilerplate(member: JavaMember, className: string, fields: JavaField[]): boolean {
  if (member.kind !== "block") return false;
  const header = member.text.slice(0, member.text.indexOf("{"));
  const m = /([\w$]+)\s*\(([^)]*)\)\s*(?:throws\s+[\w.,\s]+)?$/.exec(header.trim());
  if (!m || /\b(class|record|enum|interface)\b/.test(header)) return false;
  const [, name, params] = m;
  if (name === className) return true; // constructor
  if (["toString", "hashCode"].includes(name) && !params.trim()) return true;
  if (name === "equals" && params.split(",").length === 1 && params.trim()) return true;
  if (name === "canEqual") return true;
  return fields.some((f) => {
    const cap = capitalize(f.name);
    return name === `get${cap}` || name === `is${cap}` || name === `set${cap}`;
  });
}

function dedent(text: string, indent: string): string {
  const lines = text.split("\n");
  const rest = lines.slice(1).filter((l) => l.trim());
  const min = rest.length ? Math.min(...rest.map((l) => l.length - l.trimStart().length)) : 0;
  return lines
    .map((l, i) => (i === 0 ? indent + l.trim() : l.trim() ? indent + l.slice(min) : ""))
    .join("\n");
}

export function toLombok(input: string, options: LombokOptions): ToolResult {
  const types = parseJavaTypes(input);
  const target = types.find((t) => t.kind === "class" && t.topLevel) ?? types.find((t) => t.kind === "class");
  if (!target) {
    const record = types.find((t) => t.kind === "record");
    return {
      ok: false,
      error: record
        ? `${record.name} is a record. Records already generate their constructor, accessors, equals, hashCode and toString, so Lombok is not needed.`
        : "No Java class was found. Paste a class with fields and its getters and setters.",
    };
  }

  const notes: string[] = [];
  const annotations = [...PRESET_ANNOTATIONS[options.preset]];
  let { noArgs, allArgs } = options;

  if (options.preset === "entity") {
    noArgs = true;
    notes.push("JPA needs a no-args constructor, so @NoArgsConstructor was added. @Data is avoided on entities because its equals, hashCode and toString can trigger lazy loading.");
  }
  if (options.preset === "value" && noArgs) {
    noArgs = false;
    notes.push("@NoArgsConstructor was skipped: @Value makes every field final.");
  }
  if (options.builder && noArgs && !allArgs) {
    allArgs = true;
    notes.push("@AllArgsConstructor was added because @Builder needs it when @NoArgsConstructor is present.");
  }
  if (options.builder) annotations.push("Builder");
  if (noArgs) annotations.push("NoArgsConstructor");
  if (allArgs && options.preset !== "value") annotations.push("AllArgsConstructor");
  if (options.builder && target.extendsName) {
    notes.push(`${target.name} extends ${target.extendsName}: consider @SuperBuilder on both classes so the builder includes inherited fields.`);
  }

  const stripped = stripComments(input);
  const packageLine = /^\s*package\s+[\w.]+\s*;/m.exec(stripped)?.[0].trim();
  const imports = (stripped.match(/^\s*import\s+(?:static\s+)?[\w.*]+\s*;/gm) ?? [])
    .map((l) => l.trim())
    .filter((l) => !/^import\s+lombok\./.test(l));
  const lombokImports = annotations.map((a) => `import lombok.${a};`);

  const fieldLines: string[] = [];
  for (const field of target.fields) {
    const isStatic = field.modifiers.includes("static");
    const keptAnnotations = field.annotations.filter((a) => !["Getter", "Setter"].includes(annotationName(a)));
    if (options.builder && field.initializer && !isStatic) keptAnnotations.unshift("@Builder.Default");

    let modifiers: string[];
    if (options.preset === "value" && !isStatic) {
      modifiers = field.modifiers.filter((m) => !["private", "final", "public", "protected"].includes(m));
    } else {
      modifiers = ["private", ...field.modifiers.filter((m) => !["private", "public", "protected"].includes(m))];
    }

    for (const a of keptAnnotations) fieldLines.push(`    ${a}`);
    const init = field.initializer ? ` = ${field.initializer.replace(/\s+/g, " ")}` : "";
    fieldLines.push(`    ${[...modifiers, field.type, field.name].join(" ")}${init};`);
  }

  const kept = target.members.filter(
    (m) => m.kind === "block" && !isBoilerplate(m, target.name, target.fields),
  );
  const removed = target.members.filter((m) => isBoilerplate(m, target.name, target.fields)).length;
  // Kept members come from the original text so their comments survive.
  const keptCode = kept.map((m) => dedent(input.slice(m.start, m.end), "    "));

  const classAnnotations = target.annotations.filter(
    (a) => !["Data", "Value", "Getter", "Setter", "Builder", "NoArgsConstructor", "AllArgsConstructor", "RequiredArgsConstructor", "ToString", "EqualsAndHashCode"].includes(annotationName(a)),
  );
  const modifiers = target.modifiers.filter((m) => !(options.preset === "value" && m === "final"));
  const header = [...modifiers, "class", target.name, target.header].filter(Boolean).join(" ");

  const body = [fieldLines.join("\n"), ...keptCode].filter(Boolean).join("\n\n");
  const lines = [
    ...(packageLine ? [packageLine, ""] : []),
    ...(imports.length || lombokImports.length ? [...imports, ...lombokImports.sort(), ""] : []),
    ...classAnnotations,
    ...annotations.map((a) => `@${a}`),
    `${header} {`,
    ...(body ? [body] : []),
    "}",
  ];

  let message = `Generated with ${annotations.map((a) => `@${a}`).join(", ")}. Removed ${removed} boilerplate ${removed === 1 ? "member" : "members"}`;
  message += kept.length ? ` and kept ${kept.length} other ${kept.length === 1 ? "member" : "members"}.` : ".";
  if (notes.length) message += ` ${notes.join(" ")}`;

  return { ok: true, output: lines.join("\n"), message };
}
