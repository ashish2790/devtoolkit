import { describe, expect, it } from "vitest";
import { IMPLEMENTED_TOOL_IDS, isImplemented } from "@/features/tools/implemented";
import { TOOL_IMPLEMENTATIONS } from "@/features/tools/implementations";
import { TOOLS, getToolById } from "@/features/tools/registry";

describe("tool implementations", () => {
  it("match the implemented-ID list used by server components", () => {
    expect(Object.keys(TOOL_IMPLEMENTATIONS).sort()).toEqual([...IMPLEMENTED_TOOL_IDS].sort());
  });

  it("only exist for registered tools", () => {
    for (const id of IMPLEMENTED_TOOL_IDS) expect(getToolById(id)).toBeDefined();
  });

  it("track the tools still to build (Task 5 must empty this list)", () => {
    expect(TOOLS.filter((t) => !isImplemented(t.id)).map((t) => t.id)).toEqual([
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
    ]);
  });
});
