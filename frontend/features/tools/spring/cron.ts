import type { ToolResult } from "@/components/tool-shell/types";

export type CronDialect = "spring" | "unix";
export type CronOptions = { dialect: CronDialect; zone: "local" | "utc" };

const MONTH_NAMES = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type FieldName = "second" | "minute" | "hour" | "dayOfMonth" | "month" | "dayOfWeek";
type Spec = { label: string; min: number; max: number; names?: string[]; offset?: number };

const SPECS: Record<FieldName, Spec> = {
  second: { label: "second", min: 0, max: 59 },
  minute: { label: "minute", min: 0, max: 59 },
  hour: { label: "hour", min: 0, max: 23 },
  dayOfMonth: { label: "day of month", min: 1, max: 31 },
  month: { label: "month", min: 1, max: 12, names: MONTH_NAMES, offset: 1 },
  dayOfWeek: { label: "day of week", min: 0, max: 7, names: DAY_NAMES, offset: 0 },
};

const MACROS: Record<CronDialect, Record<string, string>> = {
  spring: {
    "@yearly": "0 0 0 1 1 *",
    "@annually": "0 0 0 1 1 *",
    "@monthly": "0 0 0 1 * *",
    "@weekly": "0 0 0 * * 0",
    "@daily": "0 0 0 * * *",
    "@midnight": "0 0 0 * * *",
    "@hourly": "0 0 * * * *",
  },
  unix: {
    "@yearly": "0 0 1 1 *",
    "@annually": "0 0 1 1 *",
    "@monthly": "0 0 1 * *",
    "@weekly": "0 0 * * 0",
    "@daily": "0 0 * * *",
    "@midnight": "0 0 * * *",
    "@hourly": "0 * * * *",
  },
};

type DayMatcher = (year: number, month: number, day: number) => boolean;

export type ParsedCron = {
  dialect: CronDialect;
  expression: string;
  tokens: Record<FieldName, string>;
  seconds: number[];
  minutes: number[];
  hours: number[];
  months: Set<number>;
  dayOfMonth: DayMatcher;
  dayOfWeek: DayMatcher;
  domRestricted: boolean;
  dowRestricted: boolean;
};

class CronError extends Error {}

const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const weekday = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

function parseValue(raw: string, spec: Spec): number {
  const upper = raw.toUpperCase();
  const named = spec.names?.indexOf(upper) ?? -1;
  if (named !== -1) return named + (spec.offset ?? 0);
  if (!/^\d+$/.test(raw)) throw new CronError(`"${raw}" is not a valid ${spec.label} value.`);
  const n = Number(raw);
  if (n < spec.min || n > spec.max) {
    throw new CronError(`${spec.label[0].toUpperCase()}${spec.label.slice(1)} values must be ${spec.min}–${spec.max}, but got ${n}.`);
  }
  return n;
}

function parseList(token: string, spec: Spec, allowQuestion: boolean): Set<number> {
  const values = new Set<number>();
  for (const part of token.split(",")) {
    if (!part) throw new CronError(`The ${spec.label} field has an empty list item.`);
    const [range, stepText, extra] = part.split("/");
    if (extra !== undefined) throw new CronError(`"${part}" has more than one "/".`);
    let step = 1;
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText) || Number(stepText) < 1) throw new CronError(`"${part}" needs a positive step after "/".`);
      step = Number(stepText);
    }
    let lo: number;
    let hi: number;
    if (range === "*" || (range === "?" && allowQuestion)) {
      lo = spec.min;
      hi = spec.max;
    } else if (range.includes("-")) {
      const [a, b] = range.split("-");
      lo = parseValue(a, spec);
      hi = parseValue(b, spec);
      if (lo > hi) throw new CronError(`The range "${range}" starts after it ends.`);
    } else {
      lo = parseValue(range, spec);
      hi = stepText !== undefined ? spec.max : lo;
    }
    for (let v = lo; v <= hi; v += step) values.add(v);
  }
  return values;
}

function parseDayOfMonth(token: string, dialect: CronDialect): DayMatcher {
  if (dialect === "spring") {
    if (token === "L") return (y, m, d) => d === daysInMonth(y, m);
    const lastMinus = /^L-(\d+)$/.exec(token);
    if (lastMinus) return (y, m, d) => d === daysInMonth(y, m) - Number(lastMinus[1]);
    if (token === "LW") {
      return (y, m, d) => {
        let last = daysInMonth(y, m);
        while ([0, 6].includes(weekday(y, m, last))) last--;
        return d === last;
      };
    }
    const nearest = /^(\d+)W$/.exec(token);
    if (nearest) {
      const target = parseValue(nearest[1], SPECS.dayOfMonth);
      return (y, m, d) => {
        const dim = daysInMonth(y, m);
        let t = Math.min(target, dim);
        const wd = weekday(y, m, t);
        if (wd === 6) t = t === 1 ? 3 : t - 1; // Saturday → Friday (or Monday on the 1st)
        else if (wd === 0) t = t === dim ? t - 2 : t + 1; // Sunday → Monday (or Friday at month end)
        return d === t;
      };
    }
  }
  const days = parseList(token, SPECS.dayOfMonth, dialect === "spring");
  return (_y, _m, d) => days.has(d);
}

function parseDayOfWeek(token: string, dialect: CronDialect): DayMatcher {
  if (dialect === "spring") {
    const last = /^(\w+)L$/.exec(token);
    if (last) {
      const dow = parseValue(last[1], SPECS.dayOfWeek) % 7;
      return (y, m, d) => weekday(y, m, d) === dow && d + 7 > daysInMonth(y, m);
    }
    const nth = /^(\w+)#([1-5])$/.exec(token);
    if (nth) {
      const dow = parseValue(nth[1], SPECS.dayOfWeek) % 7;
      const n = Number(nth[2]);
      return (y, m, d) => weekday(y, m, d) === dow && Math.ceil(d / 7) === n;
    }
  }
  const days = new Set([...parseList(token, SPECS.dayOfWeek, dialect === "spring")].map((d) => d % 7));
  return (y, m, d) => days.has(weekday(y, m, d));
}

const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);
const unrestricted = (t: string) => t === "*" || t === "?";

export function parseCron(input: string, dialect: CronDialect): ParsedCron {
  const trimmed = input.trim().replace(/\s+/g, " ");
  if (dialect === "unix" && trimmed.toLowerCase() === "@reboot") {
    throw new CronError("@reboot runs once when cron starts, not on a schedule, so there are no run times to show.");
  }
  const expression = MACROS[dialect][trimmed.toLowerCase()] ?? trimmed;
  const parts = expression.split(" ");
  const expected = dialect === "spring" ? 6 : 5;

  if (parts.length !== expected) {
    let hint = "";
    if (dialect === "spring" && parts.length === 5) hint = ' This looks like a Unix crontab expression; switch the format to Unix, or add a seconds field (for example "0 " + expression).';
    if (dialect === "unix" && parts.length === 6) hint = " This looks like a Spring expression with a seconds field; switch the format to Spring.";
    if (dialect === "spring" && parts.length === 7) hint = " Quartz's optional year field is not supported by Spring's @Scheduled.";
    throw new CronError(`A ${dialect === "spring" ? "Spring" : "Unix"} cron expression has ${expected} fields, but this has ${parts.length}.${hint}`);
  }

  const fields = dialect === "spring" ? parts : ["0", ...parts];
  const tokens: Record<FieldName, string> = {
    second: fields[0],
    minute: fields[1],
    hour: fields[2],
    dayOfMonth: fields[3],
    month: fields[4],
    dayOfWeek: fields[5],
  };

  const wrap = <T,>(name: FieldName, fn: () => T): T => {
    try {
      return fn();
    } catch (e) {
      if (e instanceof CronError) throw new CronError(`Invalid ${SPECS[name].label} field "${tokens[name]}": ${e.message}`);
      throw e;
    }
  };

  return {
    dialect,
    expression,
    tokens,
    seconds: wrap("second", () => sorted(parseList(tokens.second, SPECS.second, false))),
    minutes: wrap("minute", () => sorted(parseList(tokens.minute, SPECS.minute, false))),
    hours: wrap("hour", () => sorted(parseList(tokens.hour, SPECS.hour, false))),
    months: wrap("month", () => parseList(tokens.month, SPECS.month, false)),
    dayOfMonth: wrap("dayOfMonth", () => parseDayOfMonth(tokens.dayOfMonth, dialect)),
    dayOfWeek: wrap("dayOfWeek", () => parseDayOfWeek(tokens.dayOfWeek, dialect)),
    domRestricted: !unrestricted(tokens.dayOfMonth),
    dowRestricted: !unrestricted(tokens.dayOfWeek),
  };
}

function dayMatches(c: ParsedCron, y: number, m: number, d: number): boolean {
  if (!c.months.has(m)) return false;
  const dom = c.dayOfMonth(y, m, d);
  const dow = c.dayOfWeek(y, m, d);
  // Unix (Vixie) cron runs when either restricted day field matches; Spring requires both.
  if (c.dialect === "unix" && c.domRestricted && c.dowRestricted) return dom || dow;
  return dom && dow;
}

/** Next run times after `from`, searching up to 8 years ahead. */
export function nextRuns(c: ParsedCron, from: Date, count: number, zone: "local" | "utc"): Date[] {
  const utc = zone === "utc";
  const parts = (t: Date) =>
    utc
      ? [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]
      : [t.getFullYear(), t.getMonth() + 1, t.getDate()];
  const make = (y: number, m: number, d: number, h = 0, mi = 0, s = 0) =>
    utc ? new Date(Date.UTC(y, m - 1, d, h, mi, s)) : new Date(y, m - 1, d, h, mi, s);

  const out: Date[] = [];
  let [y, m, d] = parts(from);
  for (let i = 0; i < 366 * 8 && out.length < count; i++) {
    if (dayMatches(c, y, m, d)) {
      for (const h of c.hours) {
        for (const mi of c.minutes) {
          for (const s of c.seconds) {
            const t = make(y, m, d, h, mi, s);
            const hour = utc ? t.getUTCHours() : t.getHours();
            if (t > from && hour === h) out.push(t); // skips times that do not exist (DST gaps)
            if (out.length >= count) return out;
          }
        }
      }
    }
    [y, m, d] = parts(make(y, m, d + 1, 12));
  }
  return out;
}

// ---------- Plain-English description ----------

function listPhrase(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function display(value: string, name: FieldName): string {
  const upper = value.toUpperCase();
  if (name === "month") {
    const i = MONTH_NAMES.indexOf(upper);
    return MONTHS[i !== -1 ? i : Number(value) - 1] ?? value;
  }
  if (name === "dayOfWeek") {
    const i = DAY_NAMES.indexOf(upper);
    return DAYS[i !== -1 ? i : Number(value) % 7] ?? value;
  }
  return value;
}

function describeItems(token: string, name: FieldName, unit: string): string {
  return listPhrase(
    token.split(",").map((part) => {
      const [range, step] = part.split("/");
      if (step) {
        const every = `every ${step} ${unit}s`;
        if (range === "*" || range === "?") return every;
        if (range.includes("-")) {
          const [a, b] = range.split("-");
          return `${every} from ${display(a, name)} through ${display(b, name)}`;
        }
        return `${every} starting at ${display(range, name)}`;
      }
      if (range.includes("-")) {
        const [a, b] = range.split("-");
        return `${display(a, name)} through ${display(b, name)}`;
      }
      return display(range, name);
    }),
  );
}

const pad = (n: number | string) => String(n).padStart(2, "0");
const single = (t: string) => /^\d+$/.test(t);
const ordinal = (n: number) => ["first", "second", "third", "fourth", "fifth"][n - 1];

function describeTime(t: Record<FieldName, string>, dialect: CronDialect): string {
  const sec = dialect === "spring" ? t.second : "0";
  if (single(sec) && single(t.minute) && single(t.hour)) {
    return `At ${pad(t.hour)}:${pad(t.minute)}${sec !== "0" ? `:${pad(sec)}` : ""}`;
  }
  const parts: string[] = [];
  if (sec !== "0") parts.push(sec === "*" ? "every second" : single(sec) ? `at second ${sec}` : describeItems(sec, "second", "second").replace(/^(\d)/, "at seconds $1"));
  if (t.minute === "*") parts.push(sec === "0" ? "every minute" : "");
  else if (single(t.minute)) parts.push(`at minute ${t.minute}`);
  else parts.push(describeItems(t.minute, "minute", "minute").replace(/^(\d)/, "at minutes $1"));

  if (t.hour === "*") {
    if (single(t.minute)) parts.push("of every hour");
  } else if (/^\d+-\d+$/.test(t.hour)) {
    const [a, b] = t.hour.split("-");
    parts.push(`between ${pad(a)}:00 and ${pad(b)}:59`);
  } else if (single(t.hour)) {
    parts.push(`during the ${pad(t.hour)}:00 hour`);
  } else {
    parts.push(describeItems(t.hour, "hour", "hour").replace(/^(\d)/, "at hours $1"));
  }
  const text = parts.filter(Boolean).join(", ").replace(", of every hour", " of every hour");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function describeDom(token: string): string | null {
  if (unrestricted(token)) return null;
  if (token === "L") return "on the last day of the month";
  if (token === "LW") return "on the last weekday of the month";
  const lastMinus = /^L-(\d+)$/.exec(token);
  if (lastMinus) return `${lastMinus[1]} ${lastMinus[1] === "1" ? "day" : "days"} before the last day of the month`;
  const nearest = /^(\d+)W$/.exec(token);
  if (nearest) return `on the weekday nearest day ${nearest[1]} of the month`;
  const items = describeItems(token, "dayOfMonth", "day");
  return items.startsWith("every") ? items : `on day ${items} of the month`;
}

function describeDow(token: string): string | null {
  if (unrestricted(token)) return null;
  const last = /^(\w+)L$/.exec(token);
  if (last) return `on the last ${display(last[1], "dayOfWeek")} of the month`;
  const nth = /^(\w+)#([1-5])$/.exec(token);
  if (nth) return `on the ${ordinal(Number(nth[2]))} ${display(nth[1], "dayOfWeek")} of the month`;
  return `on ${describeItems(token, "dayOfWeek", "day")}`;
}

export function describeCron(c: ParsedCron): string {
  const t = c.tokens;
  const parts = [describeTime(t, c.dialect)];
  const dom = describeDom(t.dayOfMonth);
  const dow = describeDow(t.dayOfWeek);
  if (dom && dow) parts.push(`${dom} ${c.dialect === "unix" ? "or" : "if it is also"} ${dow.replace(/^on /, c.dialect === "unix" ? "on " : "")}`);
  else if (dom || dow) parts.push((dom ?? dow) as string);
  if (!unrestricted(t.month)) {
    const months = describeItems(t.month, "month", "month");
    parts.push(months.startsWith("every") ? months : `in ${months}`);
  }
  return `${parts.join(", ")}.`;
}

// ---------- Tool ----------

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatRun(t: Date, zone: "local" | "utc"): string {
  const u = zone === "utc";
  const y = u ? t.getUTCFullYear() : t.getFullYear();
  const mo = (u ? t.getUTCMonth() : t.getMonth()) + 1;
  const d = u ? t.getUTCDate() : t.getDate();
  const h = u ? t.getUTCHours() : t.getHours();
  const mi = u ? t.getUTCMinutes() : t.getMinutes();
  const s = u ? t.getUTCSeconds() : t.getSeconds();
  const wd = u ? t.getUTCDay() : t.getDay();
  return `${y}-${pad(mo)}-${pad(d)} ${pad(h)}:${pad(mi)}:${pad(s)}  ${WEEKDAY_SHORT[wd]}`;
}

export function explainCron(input: string, { dialect, zone }: CronOptions, now: Date, timeZoneName: string): ToolResult {
  let c: ParsedCron;
  try {
    c = parseCron(input, dialect);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const labels: [FieldName, string][] = [
    ["second", "Second"],
    ["minute", "Minute"],
    ["hour", "Hour"],
    ["dayOfMonth", "Day of month"],
    ["month", "Month"],
    ["dayOfWeek", "Day of week"],
  ];
  const shown = dialect === "spring" ? labels : labels.slice(1);
  const runs = nextRuns(c, now, 5, zone);
  const zoneLabel = zone === "utc" ? "UTC" : timeZoneName;
  const description = describeCron(c);

  const lines = [
    `Meaning: ${description}`,
    "",
    "Fields",
    ...shown.map(([name, label]) => `${label.padEnd(13)} ${c.tokens[name]}`),
    "",
    `Next ${runs.length || 5} runs (${zoneLabel})`,
    ...(runs.length ? runs.map((r) => formatRun(r, zone)) : ["None in the next 8 years. Check for impossible dates such as 30 February."]),
  ];

  if (c.domRestricted && c.dowRestricted) {
    lines.push(
      "",
      dialect === "unix"
        ? "Note: both day fields are restricted, so Unix cron runs when either one matches."
        : "Note: both day fields are restricted, so Spring runs only on days that match both.",
    );
  }

  const springOnly = /[LW#?]/.test(`${c.tokens.dayOfMonth} ${c.tokens.dayOfWeek}`);
  lines.push("", "Usage");
  if (dialect === "spring") {
    lines.push(`@Scheduled(cron = "${input.trim()}", zone = "${zone === "utc" ? "UTC" : timeZoneName}")`);
    if (c.tokens.second === "0" && !springOnly) {
      lines.push(`Unix crontab equivalent: ${c.expression.split(" ").slice(1).join(" ")} /path/to/command`);
    }
  } else {
    lines.push(`crontab: ${input.trim()} /path/to/command`);
    lines.push(`Spring @Scheduled equivalent: @Scheduled(cron = "0 ${c.expression}")`);
  }

  return { ok: true, output: lines.join("\n"), message: description };
}
