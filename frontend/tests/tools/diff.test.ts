import { describe, expect, it } from "vitest";
import { MAX_DIFF_INPUT, computeDiff } from "@/features/tools/text/diff";

const diff = (a: string, b: string, ignoreWhitespace = false) => computeDiff(a, b, { ignoreWhitespace });

function ok(result: ReturnType<typeof computeDiff>) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe("computeDiff", () => {
  it("pairs changed lines side by side with line numbers", () => {
    const result = ok(diff("a\nb\nc", "a\nB\nc\nd"));
    expect(result.rows).toEqual([
      { kind: "equal", oldNo: 1, oldText: "a", newNo: 1, newText: "a" },
      { kind: "changed", oldNo: 2, oldText: "b", newNo: 2, newText: "B" },
      { kind: "equal", oldNo: 3, oldText: "c", newNo: 3, newText: "c" },
      { kind: "added", oldNo: null, oldText: null, newNo: 4, newText: "d" },
    ]);
    expect([result.added, result.removed, result.unchanged]).toEqual([2, 1, 2]);
  });

  it("shows uneven replacements as changed plus one-sided rows", () => {
    const result = ok(diff("x\none\ntwo\ny", "x\nuno\ny"));
    expect(result.rows.map((r) => r.kind)).toEqual(["equal", "changed", "removed", "equal"]);
  });

  it("reports identical texts", () => {
    const result = ok(diff("same\ntext", "same\ntext"));
    expect(result.added + result.removed).toBe(0);
  });

  it("ignores trailing newline and CRLF differences", () => {
    expect(ok(diff("a\nb", "a\nb\n")).added).toBe(0);
    expect(ok(diff("a\r\nb\r\n", "a\nb\n")).added).toBe(0);
  });

  it("can ignore leading and trailing whitespace, but not whitespace inside a line", () => {
    expect(ok(diff("  indented\nx \n", "indented\nx\n")).added).toBe(2);
    expect(ok(diff("  indented\nx \n", "indented\nx\n", true)).added).toBe(0);
    expect(ok(diff("a  b\n", "a b\n", true)).added).toBe(1);
  });

  it("produces a unified patch", () => {
    const { patch } = ok(diff("a\nb\nc\n", "a\nB\nc\n"));
    expect(patch).toContain("--- original.txt");
    expect(patch).toContain("+++ changed.txt");
    expect(patch).toMatch(/@@ -1,3 \+1,3 @@/);
    expect(patch).toContain("\n-b\n+B\n");
  });

  it("rejects inputs over the size limit", () => {
    const result = diff("x".repeat(MAX_DIFF_INPUT + 1), "y");
    expect(!result.ok && result.error).toMatch(/at most/);
  });
});
