import { parseAllDocuments, stringify } from "yaml";
import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";
import { parseJson, withPrecisionWarning } from "./json";

export type YamlDirection = "yaml-to-json" | "json-to-yaml";
export type YamlJsonOptions = { direction: YamlDirection };

/** Caps alias expansion so "billion laughs" documents are rejected instead of exhausting memory. */
const MAX_ALIAS_COUNT = 100;

function firstLine(message: string): string {
  return message.split("\n")[0].trim();
}

function yamlToJson(input: string): ToolResult {
  try {
    // The default YAML 1.2 core schema only builds plain data; custom tags never execute code.
    const docs = parseAllDocuments(input);
    if (!Array.isArray(docs) || docs.length === 0) {
      return { ok: false, error: "No YAML content found." };
    }
    for (const doc of docs) {
      if (doc.errors.length > 0) return { ok: false, error: `Invalid YAML: ${firstLine(doc.errors[0].message)}` };
    }
    const values = docs.map((doc) => doc.toJS({ maxAliasCount: MAX_ALIAS_COUNT }) as unknown);
    const value = values.length === 1 ? values[0] : values;
    return {
      ok: true,
      output: JSON.stringify(value ?? null, null, 2),
      message:
        values.length === 1
          ? "Converted YAML to JSON."
          : `Converted ${plural(values.length, "YAML document")} to a JSON array.`,
    };
  } catch (e) {
    if (e instanceof RangeError) return { ok: false, error: "YAML is nested too deeply to process." };
    return { ok: false, error: `Invalid YAML: ${firstLine(e instanceof Error ? e.message : String(e))}` };
  }
}

function jsonToYaml(input: string): ToolResult {
  const parsed = parseJson(input);
  if (!parsed.ok) return parsed;
  try {
    const output = stringify(parsed.value, { lineWidth: 0 });
    return { ok: true, output, message: withPrecisionWarning("Converted JSON to YAML.", input) };
  } catch {
    return { ok: false, error: "This JSON could not be converted to YAML." };
  }
}

export function convertYamlJson(input: string, { direction }: YamlJsonOptions): ToolResult {
  return direction === "yaml-to-json" ? yamlToJson(input) : jsonToYaml(input);
}
