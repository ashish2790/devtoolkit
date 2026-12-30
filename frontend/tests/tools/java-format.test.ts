// @vitest-environment node
// Runs the real Prettier Java plugin (tree-sitter WebAssembly) in Node.
import { describe, expect, it } from "vitest";
import { formatJava } from "@/features/tools/java/java-format";

describe("formatJava", () => {
  it("formats a class with the chosen indentation", { timeout: 30_000 }, async () => {
    const four = await formatJava("public class A{void b(){int x=1;}}", { tabWidth: "4", printWidth: "100" });
    expect(four.ok).toBe(true);
    expect(four.ok && four.output).toContain("    void b() {\n        int x = 1;\n    }");

    const two = await formatJava("public class A{void b(){int x=1;}}", { tabWidth: "2", printWidth: "100" });
    expect(two.ok && two.output).toContain("  void b() {\n    int x = 1;\n  }");
  });

  it("wraps long lines at the chosen width", { timeout: 30_000 }, async () => {
    const call = `class A { void b() { service.process(firstArgument, secondArgument, thirdArgument, fourthArgument); } }`;
    const narrow = await formatJava(call, { tabWidth: "4", printWidth: "80" });
    const wide = await formatJava(call, { tabWidth: "4", printWidth: "120" });
    expect(narrow.ok && narrow.output.split("\n").length).toBeGreaterThan(wide.ok ? wide.output.split("\n").length : 0);
  });

  it("explains code that is not valid Java", { timeout: 30_000 }, async () => {
    const result = await formatJava("public class Broken { void run() {", { tabWidth: "4", printWidth: "100" });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/could not be parsed as Java/);
  });
});
