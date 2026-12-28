import { describe, expect, it } from "vitest";
import { MAX_JSON_DEPTH, describeJsonError, formatJson } from "@/features/tools/json/json";

const fmt = (input: string, indent: "2" | "4" | "tab" = "2", sortKeys = false) =>
  formatJson(input, { indent, sortKeys });

function output(result: ReturnType<typeof formatJson>): string {
  if (!result.ok) throw new Error(`Expected success, got: ${result.error}`);
  return result.output;
}

describe("formatJson", () => {
  it("formats with 2 spaces, 4 spaces or tabs", () => {
    expect(output(fmt('{"a":1,"b":[true,null]}'))).toBe('{\n  "a": 1,\n  "b": [\n    true,\n    null\n  ]\n}');
    expect(output(fmt('{"a":1}', "4"))).toBe('{\n    "a": 1\n}');
    expect(output(fmt('{"a":1}', "tab"))).toBe('{\n\t"a": 1\n}');
  });

  it("reports the number of lines", () => {
    const result = fmt('{"a":1}');
    expect(result.ok && result.message).toBe("Formatted 3 lines.");
  });

  it("formats top-level primitives and preserves unicode", () => {
    expect(output(fmt("42"))).toBe("42");
    expect(output(fmt('{"msg":"héllo 😀 日本"}'))).toContain("héllo 😀 日本");
  });

  it("sorts keys recursively but keeps array order", () => {
    expect(output(fmt('{"b":{"z":1,"y":2},"a":[3,1,2]}', "2", true))).toBe(
      '{\n  "a": [\n    3,\n    1,\n    2\n  ],\n  "b": {\n    "y": 2,\n    "z": 1\n  }\n}',
    );
  });

  it('keeps a "__proto__" key as data without polluting prototypes', () => {
    const result = output(fmt('{"__proto__":{"polluted":true},"b":1}', "2", true));
    expect(result).toContain('"__proto__"');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("explains syntax errors with a line and column", () => {
    const trailingComma = fmt('{"a": 1,}');
    expect(trailingComma.ok).toBe(false);
    expect(!trailingComma.ok && trailingComma.error).toMatch(/^Invalid JSON at line 1, column \d+/);

    const missingComma = fmt('{\n  "name": "DevToolkit"\n  "version": 1\n}');
    expect(!missingComma.ok && missingComma.error).toMatch(/^Invalid JSON at line 3, column \d+/);
  });

  it("rejects JSON nested beyond the depth limit", () => {
    const ok = "[".repeat(MAX_JSON_DEPTH) + "]".repeat(MAX_JSON_DEPTH);
    expect(fmt(ok).ok).toBe(true);

    const tooDeep = "[".repeat(MAX_JSON_DEPTH + 1) + "]".repeat(MAX_JSON_DEPTH + 1);
    const result = fmt(tooDeep);
    expect(!result.ok && result.error).toMatch(/nested/);
  });

  it("fails safely on pathologically deep input", () => {
    const n = 100_000;
    expect(() => fmt("[".repeat(n) + "]".repeat(n))).not.toThrow();
    expect(fmt("[".repeat(n) + "]".repeat(n)).ok).toBe(false);
  });

  it("handles large input", () => {
    const big = JSON.stringify(Array.from({ length: 20_000 }, (_, i) => ({ id: i, name: `item-${i}` })));
    const result = fmt(big);
    expect(result.ok).toBe(true);
    expect(JSON.parse(output(result))).toHaveLength(20_000);
  });
});

describe("describeJsonError", () => {
  it("computes line and column from a position", () => {
    expect(describeJsonError(new SyntaxError("Unexpected token in JSON at position 4"), "{\n  x")).toBe(
      "Invalid JSON at line 2, column 3: Unexpected token",
    );
  });

  it("understands Firefox-style messages", () => {
    expect(
      describeJsonError(
        new SyntaxError("JSON.parse: expected ',' or '}' after property value in object at line 3 column 3 of the JSON data"),
        "",
      ),
    ).toBe("Invalid JSON at line 3, column 3: expected ',' or '}' after property value in object");
  });

  it("falls back to the message when no location is given", () => {
    expect(describeJsonError(new SyntaxError("Unexpected end of JSON input"), "{")).toBe(
      "Invalid JSON: Unexpected end of JSON input",
    );
  });
});
