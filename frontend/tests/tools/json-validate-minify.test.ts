import { describe, expect, it } from "vitest";
import {
  UNSAFE_INTEGER_WARNING,
  formatJson,
  hasUnsafeIntegers,
  minifyJson,
  validateJson,
} from "@/features/tools/json/json";

describe("validateJson", () => {
  it("summarizes valid JSON", () => {
    const result = validateJson('{"a":1,"b":{"c":[1,2]}}');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe(
      ["Valid JSON", "Top-level type: object", "Keys: 2", "Nesting depth: 3", "Size: 23 B"].join("\n"),
    );
    expect(result.message).toBe("Valid JSON.");
  });

  it("describes arrays and primitives", () => {
    const array = validateJson("[1,2,3]");
    expect(array.ok && array.output).toContain("Items: 3");
    const primitive = validateJson('"hello"');
    expect(primitive.ok && primitive.output).toContain("Top-level type: string\nNesting depth: 0");
  });

  it("reports the location of invalid JSON", () => {
    const result = validateJson("{\n  'a': 1\n}");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Invalid JSON at line 2/);
  });
});

describe("minifyJson", () => {
  it("removes whitespace and reports the size change", () => {
    const result = minifyJson('{\n  "a": 1,\n  "b": [\n    true\n  ]\n}');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toBe('{"a":1,"b":[true]}');
    expect(result.message).toMatch(/^Minified from 35 B to 18 B \(49% smaller\)\.$/);
  });

  it("rejects invalid JSON", () => {
    expect(minifyJson("{").ok).toBe(false);
  });
});

describe("large integer precision", () => {
  it("detects integers beyond 2^53 outside strings only", () => {
    expect(hasUnsafeIntegers('{"id": 9007199254740993}')).toBe(true);
    expect(hasUnsafeIntegers('{"id": -9007199254740993}')).toBe(true);
    expect(hasUnsafeIntegers('{"id": 9007199254740991}')).toBe(false);
    expect(hasUnsafeIntegers('{"id": "9007199254740993"}')).toBe(false);
    expect(hasUnsafeIntegers('{"n": 1.5e300, "x": 0.12345678901234567890}')).toBe(false);
    expect(hasUnsafeIntegers('{"s": "escaped \\" 9007199254740993"}')).toBe(false);
  });

  it("warns in formatter and minifier messages", () => {
    const input = '{"id": 1234567890123456789}';
    const formatted = formatJson(input, { indent: "2", sortKeys: false });
    const minified = minifyJson(input);
    expect(formatted.ok && formatted.message).toContain(UNSAFE_INTEGER_WARNING);
    expect(minified.ok && minified.message).toContain(UNSAFE_INTEGER_WARNING);
  });
});
