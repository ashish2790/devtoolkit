import { describe, expect, it } from "vitest";
import { MAX_MATCHES, executeRegex, validateFlags, type RegexResult } from "@/features/tools/text/regex";
import { TIMEOUT_ERROR, createRegexRunner, type WorkerLike } from "@/features/tools/text/regex-runner";

function matches(result: RegexResult) {
  if (!result.ok) throw new Error(result.error);
  return result.matches;
}

describe("executeRegex", () => {
  it("finds every match with the g flag and only the first without it", () => {
    expect(matches(executeRegex({ pattern: String.raw`\d+`, flags: "g", text: "a1 b22 c333" })).map((m) => m.value)).toEqual([
      "1",
      "22",
      "333",
    ]);
    expect(matches(executeRegex({ pattern: String.raw`\d+`, flags: "", text: "a1 b22" })).map((m) => m.value)).toEqual(["1"]);
  });

  it("reports positions, numbered groups and named groups", () => {
    const [m] = matches(
      executeRegex({ pattern: String.raw`(?<year>\d{4})-(\d{2})`, flags: "g", text: "on 2026-01" }),
    );
    expect(m).toEqual({ index: 3, end: 10, value: "2026-01", groups: ["2026", "01"], named: { year: "2026" } });
  });

  it("records unmatched optional groups as undefined", () => {
    const [m] = matches(executeRegex({ pattern: "(a)|(b)", flags: "", text: "b" }));
    expect(m.groups).toEqual([undefined, "b"]);
  });

  it("advances past empty matches instead of looping forever", () => {
    expect(matches(executeRegex({ pattern: "a*", flags: "g", text: "baaac" })).map((m) => [m.index, m.value])).toEqual([
      [0, ""],
      [1, "aaa"],
      [4, ""],
      [5, ""],
    ]);
  });

  it("steps over whole code points in unicode mode", () => {
    expect(matches(executeRegex({ pattern: "", flags: "gu", text: "😀x" })).map((m) => m.index)).toEqual([0, 2, 3]);
  });

  it(`stops after ${MAX_MATCHES} matches`, () => {
    const result = executeRegex({ pattern: ".", flags: "g", text: "x".repeat(MAX_MATCHES + 500) });
    expect(result.ok && result.matches.length).toBe(MAX_MATCHES);
    expect(result.ok && result.truncated).toBe(true);
  });

  it("explains invalid patterns without echoing them", () => {
    const result = executeRegex({ pattern: "(unclosed", flags: "", text: "" });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Invalid pattern: /);
    expect(!result.ok && result.error).not.toContain("/(unclosed/");
  });

  it("validates flags", () => {
    expect(validateFlags("gim")).toBeNull();
    expect(validateFlags("gx")).toMatch(/can only contain/);
    expect(validateFlags("gg")).toMatch(/only be used once/);
    expect(validateFlags("uv")).toMatch(/cannot be used together/);
  });
});

class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  constructor(private readonly behavior: "respond" | "hang" | "crash") {}
  postMessage(message: unknown) {
    const { id, request } = message as { id: number; request: Parameters<typeof executeRegex>[0] };
    if (this.behavior === "respond") {
      setTimeout(() => this.onmessage?.({ data: { id, result: executeRegex(request) } } as MessageEvent), 0);
    } else if (this.behavior === "crash") {
      setTimeout(() => this.onerror?.({} as ErrorEvent), 0);
    }
  }
  terminate() {
    this.terminated = true;
  }
}

describe("createRegexRunner", () => {
  const request = { pattern: "b", flags: "g", text: "abc" };

  it("returns results from the worker", async () => {
    const runner = createRegexRunner(() => new FakeWorker("respond"), 200);
    const result = await runner.run(request);
    expect(result.ok && result.matches[0].index).toBe(1);
  });

  it("stops a pattern that runs too long and terminates its worker", async () => {
    const workers: FakeWorker[] = [];
    const runner = createRegexRunner(() => {
      const w = new FakeWorker(workers.length === 0 ? "hang" : "respond");
      workers.push(w);
      return w;
    }, 30);

    expect(await runner.run(request)).toEqual({ ok: false, error: TIMEOUT_ERROR });
    expect(workers[0].terminated).toBe(true);

    // The next run gets a fresh worker and works normally.
    expect((await runner.run(request)).ok).toBe(true);
    expect(workers).toHaveLength(2);
  });

  it("cancels a stuck run when a newer one starts", async () => {
    const workers: FakeWorker[] = [];
    const runner = createRegexRunner(() => {
      const w = new FakeWorker(workers.length === 0 ? "hang" : "respond");
      workers.push(w);
      return w;
    }, 1000);

    const first = runner.run(request);
    const second = runner.run(request);
    expect(await first).toEqual({ ok: false, error: "Cancelled." });
    expect((await second).ok).toBe(true);
    expect(workers[0].terminated).toBe(true);
  });

  it("recovers when the worker crashes", async () => {
    const runner = createRegexRunner(() => new FakeWorker("crash"), 200);
    const result = await runner.run(request);
    expect(!result.ok && result.error).toMatch(/stopped unexpectedly/);
  });
});
