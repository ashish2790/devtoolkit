import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  TOOLS,
  TOOL_CATEGORY_IDS,
  getActiveCategories,
  getFeaturedTools,
  getRelatedTools,
  getToolBySlug,
  resolveToolIds,
  toolHref,
  type ToolMeta,
} from "@/features/tools/registry";

const PHASE_1_IDS = [
  "json-formatter",
  "json-validator",
  "json-minifier",
  "json-to-csv",
  "csv-to-json",
  "xml-formatter",
  "yaml-json",
  "base64",
  "url-encoder",
  "jwt-inspector",
  "uuid",
  "hash-generator",
  "regex-tester",
  "timestamp",
  "diff",
];

const PHASE_2_IDS = [
  "java-formatter",
  "java-to-json",
  "lombok",
  "spring-properties",
  "cron",
  "stacktrace",
  "maven",
  "gradle",
  "http-status",
];

const PHASE_3_IDS = [
  "sql-formatter",
  "sql-insert",
  "sql-explain",
  "curl-builder",
  "header-parser",
  "openapi-viewer",
  "log-parser",
  "correlation-id",
];

const duplicates = (values: string[]) => values.filter((v, i) => values.indexOf(v) !== i);

describe("tool registry", () => {
  it("has unique ids, slugs and names", () => {
    expect(duplicates(TOOLS.map((t) => t.id))).toEqual([]);
    expect(duplicates(TOOLS.map((t) => t.slug))).toEqual([]);
    expect(duplicates(TOOLS.map((t) => t.name))).toEqual([]);
  });

  it("contains exactly the catalog tools built so far", () => {
    expect(TOOLS.map((t) => t.id).sort()).toEqual([...PHASE_1_IDS, ...PHASE_2_IDS, ...PHASE_3_IDS].sort());
  });

  it.each(TOOLS.map((t): [string, ToolMeta] => [t.id, t]))("%s has complete, valid metadata", (_id, tool) => {
    expect(tool.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(tool.name.trim()).not.toBe("");
    expect(TOOL_CATEGORY_IDS).toContain(tool.category);
    expect(["free", "premium", "freemium"]).toContain(tool.access);
    expect(["browser", "server"]).toContain(tool.execution);

    expect(tool.description.length).toBeGreaterThanOrEqual(50);
    expect(tool.description.length).toBeLessThanOrEqual(160);
    expect(tool.description).toMatch(/\.$/);

    expect(tool.keywords.length).toBeGreaterThanOrEqual(3);
    expect(duplicates(tool.keywords)).toEqual([]);
    for (const k of tool.keywords) expect(k).toBe(k.toLowerCase().trim());
  });

  it("marks Phase 1 and 2 tools as free and browser-only", () => {
    for (const tool of TOOLS) {
      expect(tool.access).toBe("free");
      expect(tool.execution).toBe("browser");
    }
  });

  it("features 6 to 8 tools", () => {
    const count = getFeaturedTools().length;
    expect(count).toBeGreaterThanOrEqual(6);
    expect(count).toBeLessThanOrEqual(8);
  });

  it("defines every category once", () => {
    expect(CATEGORIES.map((c) => c.id).sort()).toEqual([...TOOL_CATEGORY_IDS].sort());
  });

  it("puts every tool in exactly one active category", () => {
    const total = getActiveCategories().reduce((sum, c) => sum + c.count, 0);
    expect(total).toBe(TOOLS.length);
    expect(getActiveCategories().every((c) => c.count > 0)).toBe(true);
  });

  it("builds stable tool URLs and resolves them back", () => {
    for (const tool of TOOLS) {
      expect(toolHref(tool)).toBe(`/tools/${tool.slug}`);
      expect(getToolBySlug(tool.slug)).toBe(tool);
    }
  });

  it("suggests related tools from the same category first, never the tool itself", () => {
    for (const tool of TOOLS) {
      const related = getRelatedTools(tool);
      expect(related.length).toBeGreaterThan(0);
      expect(related.length).toBeLessThanOrEqual(4);
      expect(related.map((t) => t.id)).not.toContain(tool.id);
      expect(duplicates(related.map((t) => t.id))).toEqual([]);
      const firstOther = related.findIndex((t) => t.category !== tool.category);
      if (firstOther !== -1) {
        expect(related.slice(firstOther).every((t) => t.category !== tool.category)).toBe(true);
      }
    }
  });

  it("drops unknown ids when resolving stored preferences", () => {
    expect(resolveToolIds(["base64", "removed-tool", "uuid"]).map((t) => t.id)).toEqual([
      "base64",
      "uuid",
    ]);
  });
});
