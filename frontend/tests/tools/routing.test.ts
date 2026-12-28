import { describe, expect, it } from "vitest";
import { decideToolRoute } from "@/features/tools/routing";

describe("decideToolRoute", () => {
  it("serves known tool slugs", () => {
    expect(decideToolRoute("/tools/json-formatter")).toEqual({ kind: "ok" });
    expect(decideToolRoute("/tools/json-formatter/")).toEqual({ kind: "ok" });
  });

  it("redirects alternate casing to the canonical lowercase URL", () => {
    expect(decideToolRoute("/tools/JSON-Formatter")).toEqual({
      kind: "redirect",
      location: "/tools/json-formatter",
    });
  });

  it("returns not-found for unknown or malformed slugs", () => {
    expect(decideToolRoute("/tools/does-not-exist")).toEqual({ kind: "not-found" });
    expect(decideToolRoute("/tools/%E0%A4%A")).toEqual({ kind: "not-found" });
  });

  it("ignores paths outside /tools/:slug", () => {
    expect(decideToolRoute("/")).toEqual({ kind: "ok" });
    expect(decideToolRoute("/pricing")).toEqual({ kind: "ok" });
  });
});
