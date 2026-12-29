import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { convertYamlJson } from "@/features/tools/json/yaml";

const toJson = (input: string) => convertYamlJson(input, { direction: "yaml-to-json" });
const toYaml = (input: string) => convertYamlJson(input, { direction: "json-to-yaml" });

function out(result: ReturnType<typeof convertYamlJson>): string {
  if (!result.ok) throw new Error(result.error);
  return result.output;
}

describe("YAML to JSON", () => {
  it("converts mappings, sequences and scalars", () => {
    const yaml = "name: DevToolkit\nversion: 2\nenabled: true\ntags:\n  - json\n  - yaml\nempty: null\n";
    expect(JSON.parse(out(toJson(yaml)))).toEqual({
      name: "DevToolkit",
      version: 2,
      enabled: true,
      tags: ["json", "yaml"],
      empty: null,
    });
  });

  it("converts multiple documents to a JSON array", () => {
    const result = toJson("a: 1\n---\nb: 2\n");
    expect(JSON.parse(out(result))).toEqual([{ a: 1 }, { b: 2 }]);
    expect(result.ok && result.message).toBe("Converted 2 YAML documents to a JSON array.");
  });

  it("reports syntax errors with a location", () => {
    const result = toJson("items: [one, two\nnext: value\n");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Invalid YAML: .*line \d+/);
  });

  it("rejects duplicate keys", () => {
    const result = toJson("a: 1\na: 2\n");
    expect(!result.ok && result.error).toMatch(/unique/i);
  });

  it("rejects alias expansion attacks (billion laughs)", () => {
    const bomb = [
      'a: &a ["x","x","x","x","x","x","x","x","x","x"]',
      "b: &b [*a,*a,*a,*a,*a,*a,*a,*a,*a,*a]",
      "c: &c [*b,*b,*b,*b,*b,*b,*b,*b,*b,*b]",
      "d: &d [*c,*c,*c,*c,*c,*c,*c,*c,*c,*c]",
      "e: &e [*d,*d,*d,*d,*d,*d,*d,*d,*d,*d]",
      "f: [*e,*e,*e,*e,*e,*e,*e,*e,*e,*e]",
    ].join("\n");
    const result = toJson(bomb);
    expect(result.ok).toBe(false);
  });

  it("treats unknown tags as data and never executes them", () => {
    expect(() => toJson('run: !!js/function "function () { globalThis.hacked = true }"')).not.toThrow();
    expect((globalThis as Record<string, unknown>).hacked).toBeUndefined();
  });

  it("handles comment-only input without crashing", () => {
    const result = toJson("# only a comment\n");
    expect(result.ok ? result.output : result.error).toMatch(/^null$|No YAML content/);
  });
});

describe("JSON to YAML", () => {
  it("converts JSON and round-trips", () => {
    const original = { name: "DevToolkit", tags: ["a", "b"], nested: { port: 8080, path: "/api" } };
    const yaml = out(toYaml(JSON.stringify(original)));
    expect(yaml).toContain("name: DevToolkit");
    expect(yaml).toContain("  port: 8080");
    expect(parse(yaml)).toEqual(original);
  });

  it("does not fold long strings", () => {
    const long = "x".repeat(200);
    expect(out(toYaml(JSON.stringify({ long })))).toBe(`long: ${long}\n`);
  });

  it("rejects invalid JSON", () => {
    const result = toYaml("{");
    expect(!result.ok && result.error).toMatch(/^Invalid JSON/);
  });
});
