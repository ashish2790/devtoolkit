import { describe, expect, it } from "vitest";
import { describeCron, explainCron, nextRuns, parseCron, type CronDialect } from "@/features/tools/spring/cron";

const runs = (expr: string, from: string, count = 3, dialect: CronDialect = "spring") =>
  nextRuns(parseCron(expr, dialect), new Date(from), count, "utc").map((d) => d.toISOString().slice(0, 16));

const describe_ = (expr: string, dialect: CronDialect = "spring") => describeCron(parseCron(expr, dialect));

describe("Spring cron", () => {
  it("explains and schedules weekdays at a fixed time", () => {
    expect(describe_("0 30 9 * * MON-FRI")).toBe("At 09:30, on Monday through Friday.");
    // 2026-01-15 is a Thursday.
    expect(runs("0 30 9 * * MON-FRI", "2026-01-15T00:00:00Z")).toEqual(["2026-01-15T09:30", "2026-01-16T09:30", "2026-01-19T09:30"]);
  });

  it("handles steps and hour ranges", () => {
    expect(describe_("0 */5 * * * *")).toBe("Every 5 minutes.");
    expect(runs("0 */5 * * * *", "2026-01-15T00:01:30Z", 2)).toEqual(["2026-01-15T00:05", "2026-01-15T00:10"]);
    expect(describe_("0 */15 9-17 * * MON-FRI")).toBe("Every 15 minutes, between 09:00 and 17:59, on Monday through Friday.");
  });

  it("supports L, LW, W, nL and # in the day fields", () => {
    expect(describe_("0 0 23 L * *")).toBe("At 23:00, on the last day of the month.");
    expect(runs("0 0 23 L * *", "2026-02-01T00:00:00Z", 2)).toEqual(["2026-02-28T23:00", "2026-03-31T23:00"]);
    expect(runs("0 0 9 LW * *", "2026-01-01T00:00:00Z", 1)).toEqual(["2026-01-30T09:00"]); // Jan 31 is a Saturday
    expect(runs("0 0 9 15W * *", "2026-02-01T00:00:00Z", 1)).toEqual(["2026-02-16T09:00"]); // Feb 15 is a Sunday
    expect(runs("0 0 9 * * 5L", "2026-01-01T00:00:00Z", 1)).toEqual(["2026-01-30T09:00"]);
    expect(describe_("0 0 8 * * MON#2")).toBe("At 08:00, on the second Monday of the month.");
    expect(runs("0 0 8 * * MON#2", "2026-01-01T00:00:00Z", 2)).toEqual(["2026-01-12T08:00", "2026-02-09T08:00"]);
  });

  it("requires both day fields to match when both are restricted", () => {
    expect(runs("0 0 0 13 * FRI", "2026-01-01T00:00:00Z", 2)).toEqual(["2026-02-13T00:00", "2026-03-13T00:00"]);
  });

  it("expands macros and treats 7 as Sunday", () => {
    expect(describe_("@daily")).toBe("At 00:00.");
    expect(runs("0 0 9 * * 7", "2026-01-15T00:00:00Z", 1)).toEqual(["2026-01-18T09:00"]);
  });

  it("explains invalid expressions precisely", () => {
    expect(() => parseCron("0 61 * * * *", "spring")).toThrow('Invalid minute field "61": Minute values must be 0–59, but got 61.');
    expect(() => parseCron("*/0 * * * * *", "spring")).toThrow(/positive step/);
    expect(() => parseCron("0 9 * * 1-5", "spring")).toThrow(/looks like a Unix crontab expression/);
    expect(() => parseCron("0 0 9 * * * 2026", "spring")).toThrow(/Quartz's optional year field/);
  });
});

describe("Unix cron", () => {
  it("uses five fields", () => {
    expect(describe_("15 2 * * *", "unix")).toBe("At 02:15.");
    expect(runs("15 2 * * *", "2026-01-15T03:00:00Z", 1, "unix")).toEqual(["2026-01-16T02:15"]);
    expect(describe_("@hourly", "unix")).toBe("At minute 0 of every hour.");
  });

  it("runs when either restricted day field matches", () => {
    expect(runs("0 0 13 * 5", "2026-02-01T00:00:00Z", 3, "unix")).toEqual(["2026-02-06T00:00", "2026-02-13T00:00", "2026-02-20T00:00"]);
  });

  it("rejects Spring-only syntax and explains @reboot", () => {
    expect(() => parseCron("0 0 L * *", "unix")).toThrow();
    expect(() => parseCron("0 0 9 * * *", "unix")).toThrow(/switch the format to Spring/);
    expect(() => parseCron("@reboot", "unix")).toThrow(/runs once when cron starts/);
  });
});

describe("explainCron", () => {
  const now = new Date("2026-01-15T00:00:00Z");

  it("lists fields, next runs and usage snippets", () => {
    const result = explainCron("0 30 9 * * MON-FRI", { dialect: "spring", zone: "utc" }, now, "UTC");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.output).toContain("Meaning: At 09:30, on Monday through Friday.");
    expect(result.output).toContain("Day of week   MON-FRI");
    expect(result.output).toContain("2026-01-15 09:30:00  Thu");
    expect(result.output).toContain('@Scheduled(cron = "0 30 9 * * MON-FRI", zone = "UTC")');
    expect(result.output).toContain("Unix crontab equivalent: 30 9 * * MON-FRI /path/to/command");
  });

  it("offers the Spring equivalent for Unix expressions", () => {
    const result = explainCron("15 2 * * *", { dialect: "unix", zone: "utc" }, now, "UTC");
    expect(result.ok && result.output).toContain('Spring @Scheduled equivalent: @Scheduled(cron = "0 15 2 * * *")');
  });

  it("reports schedules that never run", () => {
    const result = explainCron("0 0 0 30 2 *", { dialect: "spring", zone: "utc" }, now, "UTC");
    expect(result.ok && result.output).toContain("None in the next 8 years");
  });
});
