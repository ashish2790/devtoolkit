// @vitest-environment node
// Node provides crypto.subtle for the SHA-256 example.
import { describe, expect, it } from "vitest";
import type { ToolResult } from "@/components/tool-shell/types";
import { convertBase64 } from "@/features/tools/encoding/base64";
import { convertUrl } from "@/features/tools/encoding/url";
import { formatJson, minifyJson } from "@/features/tools/json/json";
import { TOOLS, type ToolMeta } from "@/features/tools/registry";
import { hashText } from "@/features/tools/security/hash";
import { TOOL_CONTENT, getToolContent } from "@/features/tools/seo";

/** Runs the real tool on each worked example, with the options its note describes. */
const EXAMPLE_RUNNERS: Record<string, (input: string) => ToolResult | Promise<ToolResult>> = {
  "json-formatter": (i) => formatJson(i, { indent: "2", sortKeys: false }),
  "json-minifier": (i) => minifyJson(i),
  base64: (i) => convertBase64(i, { mode: "encode", urlSafe: false }),
  "url-encoder": (i) => convertUrl(i, { mode: "encode", scope: "component", plusAsSpace: false }),
  "hash-generator": (i) => hashText(i, { algorithm: "SHA-256", encoding: "hex" }),
};

const SUFFIX = " | DevToolkit";
const all = Object.entries(TOOL_CONTENT);
const paragraphs = all.flatMap(([, c]) => c.about);

describe("tool page content", () => {
  it("exists for exactly the registered tools", () => {
    expect(Object.keys(TOOL_CONTENT).sort()).toEqual(TOOLS.map((t) => t.id).sort());
  });

  it("uses a unique search title of 60 characters or fewer, including the site suffix", () => {
    const titles = all.map(([, c]) => c.seoTitle);
    expect(new Set(titles).size).toBe(titles.length);
    for (const title of titles) expect((title + SUFFIX).length, title).toBeLessThanOrEqual(60);
  });

  it("never repeats a paragraph on two pages", () => {
    expect(new Set(paragraphs).size).toBe(paragraphs.length);
  });

  it.each(TOOLS.map((t): [string, ToolMeta] => [t.id, t]))("%s has every section filled in", (id) => {
    const c = getToolContent(id)!;
    expect(c.about.length).toBeGreaterThanOrEqual(1);
    expect(c.about.length).toBeLessThanOrEqual(2);
    for (const p of c.about) expect(p.length).toBeGreaterThanOrEqual(80);
    expect(c.steps.length).toBeGreaterThanOrEqual(2);
    expect(c.troubleshooting.length).toBeGreaterThanOrEqual(1);
    expect(c.faqs.length).toBeGreaterThanOrEqual(2);
    expect(new Set(c.faqs.map((f) => f.question)).size).toBe(c.faqs.length);

    const sentences = [
      ...c.about,
      ...c.steps,
      ...c.troubleshooting.flatMap((t) => [t.problem, t.fix]),
      ...c.faqs.map((f) => f.answer),
      ...(c.privacy ? [c.privacy] : []),
    ];
    for (const s of sentences) expect(s.trim(), s).toMatch(/[.!?]$/);
    for (const f of c.faqs) expect(f.question).toMatch(/\?$/);
  });

  it("has a runner for every worked example, so none can go stale", () => {
    const withExamples = all.filter(([, c]) => c.example).map(([id]) => id);
    expect(withExamples.sort()).toEqual(Object.keys(EXAMPLE_RUNNERS).sort());
  });

  it.each(Object.keys(EXAMPLE_RUNNERS))("%s example output matches the real tool", async (id) => {
    const { input, output } = getToolContent(id)!.example!;
    const result = await EXAMPLE_RUNNERS[id](input);
    expect(result).toMatchObject({ ok: true, output });
  });
});
