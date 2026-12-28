import { describe, expect, it } from "vitest";
import { TOOLS } from "@/features/tools/registry";
import { searchTools } from "@/features/tools/search";

const ids = (query: string, category?: Parameters<typeof searchTools>[2]) =>
  searchTools(TOOLS, query, category).map((t) => t.id);

describe("searchTools", () => {
  it("returns every tool alphabetically for an empty or blank query", () => {
    const names = searchTools(TOOLS, "   ").map((t) => t.name);
    expect(names).toHaveLength(TOOLS.length);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("matches by tool name and ranks the closest name first", () => {
    expect(ids("json formatter")[0]).toBe("json-formatter");
    expect(ids("regex")[0]).toBe("regex-tester");
  });

  it("matches by keyword", () => {
    const result = ids("beautify");
    expect(result).toContain("json-formatter");
    expect(result).toContain("xml-formatter");
    expect(result).not.toContain("base64");
  });

  it("matches by category name", () => {
    expect(ids("encoding")).toEqual(["base64", "url-encoder"]);
    expect(ids("date")).toContain("timestamp");
  });

  it("is case-insensitive", () => {
    expect(ids("SHA256")[0]).toBe("hash-generator");
  });

  it("requires every word to match", () => {
    expect(ids("jwt claims")).toEqual(["jwt-inspector"]);
    expect(ids("jwt csv")).toEqual([]);
  });

  it("filters by category, with or without a query", () => {
    const json = searchTools(TOOLS, "", { category: "json" });
    expect(json.length).toBeGreaterThan(0);
    expect(json.every((t) => t.category === "json")).toBe(true);

    const converters = ids("convert", { category: "json" });
    expect(converters).toEqual(expect.arrayContaining(["json-to-csv", "csv-to-json", "yaml-json"]));
    expect(converters).not.toContain("timestamp");
  });

  it("returns nothing for unknown terms and tolerates very long input", () => {
    expect(ids("zzzzzz")).toEqual([]);
    expect(() => searchTools(TOOLS, "a".repeat(10_000))).not.toThrow();
  });
});
