import type { ToolResult } from "@/components/tool-shell/types";
import { relativeTime } from "@/lib/time";

export type TimestampUnit = "auto" | "s" | "ms" | "us" | "ns";

export type TimestampOptions = {
  mode: "to-date" | "to-timestamp";
  unit: TimestampUnit;
  /** For dates without an offset: UTC, or the browser's local time zone. */
  assumeUtc: boolean;
};

const MAX_DATE_MS = 8.64e15;
const UNIT_NAMES: Record<Exclude<TimestampUnit, "auto">, string> = {
  s: "seconds",
  ms: "milliseconds",
  us: "microseconds",
  ns: "nanoseconds",
};
const TO_MS: Record<Exclude<TimestampUnit, "auto">, number> = { s: 1000, ms: 1, us: 1e-3, ns: 1e-6 };

/** Guesses the unit from the number of integer digits (10 = s, 13 = ms, 16 = µs, 19 = ns). */
export function detectUnit(integerDigits: number): Exclude<TimestampUnit, "auto"> {
  if (integerDigits <= 11) return "s";
  if (integerDigits <= 14) return "ms";
  if (integerDigits <= 17) return "us";
  return "ns";
}

function formatLocal(date: Date, timeZone: string): { text: string; zone: string } {
  try {
    return {
      text: new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "long", timeZone }).format(date),
      zone: timeZone,
    };
  } catch {
    return {
      text: new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "long", timeZone: "UTC" }).format(date),
      zone: "UTC",
    };
  }
}

function describe(ms: number, nowMs: number): string[] {
  return [
    `Unix seconds: ${Math.floor(ms / 1000)}`,
    `Unix milliseconds: ${Math.round(ms)}`,
    `UTC: ${new Date(ms).toISOString()}`,
    `Relative: ${relativeTime(ms, nowMs)}`,
  ];
}

function toDate(input: string, unit: TimestampUnit, nowMs: number, timeZone: string): ToolResult {
  const value = input.trim().replace(/[_,\s]/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(value)) {
    return {
      ok: false,
      error: "Enter a Unix timestamp such as 1768469400 (seconds) or 1768469400000 (milliseconds).",
    };
  }
  const resolved = unit === "auto" ? detectUnit(value.replace(/^-/, "").split(".")[0].length) : unit;
  const ms = Number(value) * TO_MS[resolved];
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_DATE_MS) {
    return { ok: false, error: "This timestamp is outside the range of dates JavaScript supports (±275,000 years)." };
  }

  const local = formatLocal(new Date(ms), timeZone);
  const lines = describe(ms, nowMs);
  lines.splice(3, 0, `Local (${local.zone}): ${local.text}`);
  return {
    ok: true,
    output: lines.join("\n"),
    message: unit === "auto" ? `Read as ${UNIT_NAMES[resolved]}.` : "Converted.",
  };
}

const DATE_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

function toTimestamp(input: string, assumeUtc: boolean, nowMs: number, timeZone: string): ToolResult {
  const m = DATE_PATTERN.exec(input.trim());
  if (!m) {
    return {
      ok: false,
      error: "Enter a date like 2026-01-15, 2026-01-15 09:30 or 2026-01-15T09:30:00Z (ISO 8601).",
    };
  }
  const [, y, mo, d, h = "0", mi = "0", s = "0", frac = "", offset] = m;
  const parts = [Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s), Number(frac.padEnd(3, "0").slice(0, 3))] as const;

  const check = new Date(Date.UTC(...parts));
  if (
    check.getUTCFullYear() !== parts[0] ||
    check.getUTCMonth() !== parts[1] ||
    check.getUTCDate() !== parts[2] ||
    check.getUTCHours() !== parts[3] ||
    check.getUTCMinutes() !== parts[4] ||
    check.getUTCSeconds() !== parts[5]
  ) {
    return { ok: false, error: "This date does not exist. Check the month, day and time values." };
  }

  let ms: number;
  let interpretation: string;
  if (offset && offset.toUpperCase() !== "Z") {
    const sign = offset.startsWith("-") ? -1 : 1;
    const digits = offset.replace(/[+:-]/g, "");
    const minutes = Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4));
    ms = check.getTime() - sign * minutes * 60_000;
    interpretation = `offset ${offset}`;
  } else if (offset || assumeUtc) {
    ms = check.getTime();
    interpretation = "UTC";
  } else {
    ms = new Date(...parts).getTime();
    interpretation = `local time (${timeZone})`;
  }

  return {
    ok: true,
    output: [...describe(ms, nowMs), `Interpreted as: ${interpretation}`].join("\n"),
    message: "Converted.",
  };
}

export function convertTimestamp(
  input: string,
  { mode, unit, assumeUtc }: TimestampOptions,
  nowMs: number,
  timeZone: string,
): ToolResult {
  return mode === "to-date" ? toDate(input, unit, nowMs, timeZone) : toTimestamp(input, assumeUtc, nowMs, timeZone);
}
