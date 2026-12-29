import { describe, expect, it } from "vitest";
import { convertTimestamp, detectUnit, type TimestampOptions } from "@/features/tools/date/timestamp";

const T = 1768469400; // 2026-01-15T09:30:00Z
const NOW = (T + 3 * 86400) * 1000;

const toDate = (input: string, unit: TimestampOptions["unit"] = "auto", tz = "Asia/Kolkata") =>
  convertTimestamp(input, { mode: "to-date", unit, assumeUtc: false }, NOW, tz);
const toTs = (input: string, assumeUtc = true) =>
  convertTimestamp(input, { mode: "to-timestamp", unit: "auto", assumeUtc }, NOW, "Asia/Kolkata");

function out(result: ReturnType<typeof convertTimestamp>): string {
  if (!result.ok) throw new Error(result.error);
  return result.output;
}

describe("timestamp to date", () => {
  it("detects seconds and describes the date in UTC, local time and relative terms", () => {
    const result = toDate(String(T));
    const output = out(result);
    expect(output).toContain("UTC: 2026-01-15T09:30:00.000Z");
    expect(output).toContain("Unix milliseconds: 1768469400000");
    expect(output).toMatch(/Local \(Asia\/Kolkata\): .*15 January 2026.*15:00:00/);
    expect(output).toContain("Relative: 3 days ago");
    expect(result.ok && result.message).toBe("Read as seconds.");
  });

  it("detects milliseconds, microseconds and nanoseconds by digit count", () => {
    for (const input of [`${T}000`, `${T}000000`, `${T}000000000`]) {
      expect(out(toDate(input))).toContain("UTC: 2026-01-15T09:30:00.000Z");
    }
    expect([detectUnit(10), detectUnit(13), detectUnit(16), detectUnit(19)]).toEqual(["s", "ms", "us", "ns"]);
  });

  it("respects an explicit unit", () => {
    expect(out(toDate(String(T), "ms"))).toContain("UTC: 1970-01-21T11:14:29.400Z");
  });

  it("handles negative, fractional and digit-grouped timestamps", () => {
    expect(out(toDate("-1"))).toContain("UTC: 1969-12-31T23:59:59.000Z");
    expect(out(toDate(`${T}.5`))).toContain("UTC: 2026-01-15T09:30:00.500Z");
    expect(out(toDate("1_768_469_400"))).toContain("UTC: 2026-01-15T09:30:00.000Z");
  });

  it("explains invalid and out-of-range input", () => {
    expect(toDate("yesterday").ok).toBe(false);
    const huge = toDate("100000000000000", "s");
    expect(!huge.ok && huge.error).toMatch(/outside the range/);
  });

  it("falls back to UTC for an unknown time zone", () => {
    expect(out(toDate(String(T), "auto", "Not/AZone"))).toContain("Local (UTC):");
  });
});

describe("date to timestamp", () => {
  it("converts ISO 8601 with Z, offsets and fractional seconds", () => {
    expect(out(toTs("2026-01-15T09:30:00Z"))).toContain(`Unix seconds: ${T}`);
    expect(out(toTs("2026-01-15 15:00:00+05:30"))).toContain(`Unix seconds: ${T}`);
    expect(out(toTs("2026-01-15T04:00:00-0530"))).toContain(`Unix seconds: ${T}`);
    expect(out(toTs("2026-01-15T09:30:00.123Z"))).toContain(`Unix milliseconds: ${T}123`);
  });

  it("treats dates without an offset as UTC or local time", () => {
    expect(out(toTs("2026-01-15"))).toContain(`Unix seconds: ${T - 9.5 * 3600}`);
    const local = out(toTs("2026-01-15 09:30", false));
    expect(local).toContain(`Unix milliseconds: ${new Date(2026, 0, 15, 9, 30).getTime()}`);
    expect(local).toContain("Interpreted as: local time (Asia/Kolkata)");
  });

  it("rejects impossible dates and unsupported formats", () => {
    expect(!toTs("2026-02-30").ok && (toTs("2026-02-30") as { error: string }).error).toMatch(/does not exist/);
    expect(toTs("15/01/2026").ok).toBe(false);
    expect(toTs("2026-01-15 25:00").ok).toBe(false);
  });
});
