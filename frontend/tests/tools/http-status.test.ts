import { describe, expect, it } from "vitest";
import { HTTP_STATUSES, searchStatuses, springSnippet, statusClass } from "@/features/tools/api/http-status";

describe("HTTP status data", () => {
  it("has unique, valid codes with complete descriptions", () => {
    const codes = HTTP_STATUSES.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const s of HTTP_STATUSES) {
      expect(s.code).toBeGreaterThanOrEqual(100);
      expect(s.code).toBeLessThan(600);
      expect(s.phrase.trim()).not.toBe("");
      expect(s.meaning).toMatch(/\.$/);
      expect(s.guidance).toMatch(/\.$/);
    }
  });

  it("uses current RFC 9110 reason phrases", () => {
    const phrase = (code: number) => HTTP_STATUSES.find((s) => s.code === code)?.phrase;
    expect(phrase(413)).toBe("Content Too Large");
    expect(phrase(416)).toBe("Range Not Satisfiable");
    expect(phrase(422)).toBe("Unprocessable Content");
  });

  it("marks only transient failures as retryable", () => {
    expect(HTTP_STATUSES.filter((s) => s.retryable).map((s) => s.code)).toEqual([408, 429, 502, 503, 504]);
  });

  it("produces Spring snippets that compile on every supported version", () => {
    const find = (code: number) => HTTP_STATUSES.find((s) => s.code === code)!;
    expect(springSnippet(find(404))).toBe("HttpStatus.NOT_FOUND");
    expect(springSnippet(find(413))).toBe("HttpStatus.valueOf(413)");
  });
});

describe("searchStatuses", () => {
  it("finds by exact code or code prefix", () => {
    expect(searchStatuses("404").map((s) => s.code)).toEqual([404]);
    expect(searchStatuses("50").map((s) => s.code)).toEqual([500, 501, 502, 503, 504, 505]);
  });

  it("finds by words in the name or guidance", () => {
    expect(searchStatuses("rate limit").map((s) => s.code)).toEqual([429]);
    expect(searchStatuses("CSRF").map((s) => s.code)).toEqual([403]);
  });

  it("filters by class", () => {
    const redirects = searchStatuses("", "3xx");
    expect(redirects.length).toBeGreaterThan(0);
    expect(redirects.every((s) => statusClass(s.code) === "3xx")).toBe(true);
  });
});
