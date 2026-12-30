import type { ToolResult } from "@/components/tool-shell/types";
import { plural } from "@/lib/format";

export type LogFormat = "auto" | "json" | "spring" | "logfmt";
export type LogLevelFilter = "all" | "debug" | "info" | "warn" | "error";
export type LogOptions = { format: LogFormat; level: LogLevelFilter; output: "table" | "json"; trace: string };
export type LogSource = "json" | "spring" | "logfmt" | "text";

export type LogEntry = {
  line: number;
  source: LogSource;
  timestamp?: string;
  level?: string;
  logger?: string;
  thread?: string;
  traceId?: string;
  spanId?: string;
  message: string;
  fields: Record<string, string>;
};

export const MAX_LOG_LINES = 20_000;

const LEVEL_ORDER = ["TRACE", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"];
const NUMERIC_LEVELS: Record<number, string> = { 10: "TRACE", 20: "DEBUG", 30: "INFO", 40: "WARN", 50: "ERROR", 60: "FATAL" };
const LEVEL_ALIASES: Record<string, string> = { WARNING: "WARN", ERR: "ERROR", CRITICAL: "FATAL", PANIC: "FATAL", INFORMATION: "INFO" };

/** Upper-cases level names and maps aliases and pino/bunyan numeric levels (30 = INFO). */
export function normalizeLevel(raw: unknown): string | undefined {
  if (typeof raw === "number") return NUMERIC_LEVELS[raw] ?? String(raw);
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const upper = raw.trim().toUpperCase();
  if (/^\d+$/.test(upper)) return NUMERIC_LEVELS[Number(upper)] ?? upper;
  return LEVEL_ALIASES[upper] ?? upper;
}

function normalizeTimestamp(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (/^\d{10}(\.\d+)?$/.test(raw)) return new Date(Number(raw) * 1000).toISOString();
  if (/^\d{13}$/.test(raw)) return new Date(Number(raw)).toISOString();
  return raw;
}

const JSON_KEYS = {
  timestamp: ["@timestamp", "timestamp", "time", "ts", "date", "datetime"],
  level: ["level", "log.level", "severity", "levelname", "lvl", "loglevel"],
  logger: ["logger", "logger_name", "log.logger", "loggerName", "name"],
  thread: ["thread", "thread_name", "process.thread.name", "threadName"],
  message: ["message", "msg", "@message"],
  traceId: ["traceId", "trace_id", "trace.id", "traceid", "mdc.traceId", "dd.trace_id"],
  spanId: ["spanId", "span_id", "span.id", "spanid", "mdc.spanId", "dd.span_id"],
} as const;

/** Flattens nested objects to dot paths (ECS logs use {"log": {"level": ...}}). */
function flatten(value: Record<string, unknown>, prefix = "", out: Record<string, unknown> = {}, depth = 0) {
  for (const [key, v] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (v && typeof v === "object" && !Array.isArray(v) && depth < 4) flatten(v as Record<string, unknown>, path, out, depth + 1);
    else out[path] = v;
  }
  return out;
}

const asText = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

function fromFields(line: number, source: LogSource, flat: Record<string, unknown>): LogEntry {
  const used = new Set<string>();
  const pick = (keys: readonly string[]) => {
    for (const k of keys) {
      if (flat[k] !== undefined && flat[k] !== null && flat[k] !== "") {
        used.add(k);
        return flat[k];
      }
    }
    return undefined;
  };
  const timestamp = pick(JSON_KEYS.timestamp);
  const level = pick(JSON_KEYS.level);
  const logger = pick(JSON_KEYS.logger);
  const thread = pick(JSON_KEYS.thread);
  const message = pick(JSON_KEYS.message);
  const traceId = pick(JSON_KEYS.traceId);
  const spanId = pick(JSON_KEYS.spanId);
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(flat)) if (!used.has(k) && v !== undefined) fields[k] = asText(v);
  return {
    line,
    source,
    timestamp: normalizeTimestamp(timestamp === undefined ? undefined : asText(timestamp)),
    level: normalizeLevel(level),
    logger: logger === undefined ? undefined : asText(logger),
    thread: thread === undefined ? undefined : asText(thread),
    traceId: traceId === undefined ? undefined : asText(traceId),
    spanId: spanId === undefined ? undefined : asText(spanId),
    message: message === undefined ? "" : asText(message),
    fields,
  };
}

function parseJsonLine(text: string, line: number): LogEntry | null {
  if (!text.trimStart().startsWith("{")) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return fromFields(line, "json", flatten(value as Record<string, unknown>));
  } catch {
    return null;
  }
}

const LOGFMT_PAIR = /([^\s="]+)=(?:"((?:[^"\\]|\\.)*)"|(\S*))/g;

function parseLogfmtLine(text: string, line: number): LogEntry | null {
  if (!/^\s*[^\s="]+=/.test(text)) return null;
  const flat: Record<string, unknown> = {};
  let count = 0;
  for (const m of text.matchAll(LOGFMT_PAIR)) {
    flat[m[1]] = m[2] !== undefined ? m[2].replace(/\\(.)/g, "$1") : m[3];
    count++;
  }
  return count >= 2 ? fromFields(line, "logfmt", flat) : null;
}

const TIMESTAMP = String.raw`\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?`;
const LEVEL = "TRACE|DEBUG|INFO|WARN|WARNING|ERROR|FATAL";
/** Spring Boot console format: timestamp, level, [Sleuth app,trace,span], PID, ---, [app] [thread] [trace-span] logger : message. */
const SPRING = new RegExp(String.raw`^(${TIMESTAMP})\s+(${LEVEL})\s+(?:\[([^\]]*)\]\s+)?(\d+)\s+---\s+(.*?)\s:(?:\s(.*))?$`);
/** Logback's default pattern: [date] time [thread] LEVEL logger - message. */
const LOGBACK = new RegExp(String.raw`^((?:\d{4}-\d{2}-\d{2}[T ])?\d{2}:\d{2}:\d{2}[.,]\d{3})\s+\[([^\]]+)\]\s+(${LEVEL})\s+(\S+)\s+-\s?(.*)$`);
const CORRELATION = /^([0-9a-f]{32}|[0-9a-f]{16})[-,]([0-9a-f]{16})$/i;

function parseSpringLine(text: string, line: number): LogEntry | null {
  const m = SPRING.exec(text);
  if (m) {
    const entry: LogEntry = { line, source: "spring", timestamp: m[1], level: normalizeLevel(m[2]), message: m[6] ?? "", fields: {} };
    if (m[3]) {
      const [app, trace, span] = m[3].split(",").map((s) => s.trim());
      if (app) entry.fields.app = app;
      if (trace) entry.traceId = trace;
      if (span) entry.spanId = span;
    }
    entry.fields.pid = m[4];
    const middle = m[5];
    const brackets = [...middle.matchAll(/\[([^\]]*)\]/g)].map((b) => b[1].trim());
    entry.logger = middle.replace(/\[[^\]]*\]/g, "").trim() || undefined;
    const plain: string[] = [];
    for (const b of brackets) {
      const c = CORRELATION.exec(b);
      if (c) [entry.traceId, entry.spanId] = [c[1], c[2]];
      else plain.push(b);
    }
    if (plain.length > 1 && plain[0]) entry.fields.app = plain[0];
    if (plain.length) entry.thread = plain[plain.length - 1] || undefined;
    return entry;
  }
  const lb = LOGBACK.exec(text);
  if (lb) {
    return { line, source: "spring", timestamp: lb[1], thread: lb[2], level: normalizeLevel(lb[3]), logger: lb[4], message: lb[5], fields: {} };
  }
  return null;
}

function parseLine(text: string, line: number, format: LogFormat): LogEntry | null {
  if (format === "json") return parseJsonLine(text, line);
  if (format === "spring") return parseSpringLine(text, line);
  if (format === "logfmt") return parseLogfmtLine(text, line);
  return parseJsonLine(text, line) ?? parseSpringLine(text, line) ?? parseLogfmtLine(text, line);
}

/** Parses log lines; lines that match no format (stack traces) are appended to the previous entry. */
export function parseLogs(input: string, format: LogFormat): LogEntry[] {
  const entries: LogEntry[] = [];
  input.split(/\r?\n/).forEach((text, i) => {
    if (!text.trim()) return;
    const entry = parseLine(text, i + 1, format);
    if (entry) entries.push(entry);
    else if (entries.length) entries[entries.length - 1].message += `\n${text}`;
    else entries.push({ line: i + 1, source: "text", message: text, fields: {} });
  });
  return entries;
}

const SOURCE_LABELS: Record<LogSource, string> = { json: "JSON", spring: "Spring Boot", logfmt: "logfmt", text: "unrecognized" };

function countBy(values: (string | undefined)[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts];
}

function tableLine(e: LogEntry): string {
  const short = Object.entries(e.fields).filter(([, v]) => !v.includes("\n"));
  const long = Object.entries(e.fields).filter(([, v]) => v.includes("\n"));
  const [first, ...rest] = e.message.split("\n");
  const head = [
    e.timestamp,
    e.level?.padEnd(5),
    e.logger,
    e.traceId && `trace=${e.traceId}`,
    first,
    short.length ? `{${short.map(([k, v]) => `${k}=${v}`).join(", ")}}` : "",
  ]
    .filter(Boolean)
    .join("  ");
  const tail = [...rest, ...long.flatMap(([k, v]) => [`${k}:`, ...v.split("\n")])].map((l) => `    ${l}`);
  return [`${String(e.line).padStart(5)}  ${head}`, ...tail].join("\n");
}

export function analyzeLogs(input: string, { format, level, output, trace }: LogOptions): ToolResult {
  const lineCount = input.split(/\r?\n/).length;
  if (lineCount > MAX_LOG_LINES) {
    return { ok: false, error: `The log has ${lineCount.toLocaleString("en-US")} lines. Paste up to ${MAX_LOG_LINES.toLocaleString("en-US")} lines at a time.` };
  }
  const entries = parseLogs(input, format);
  if (!entries.length) return { ok: false, error: "Paste log lines in JSON, logfmt or Spring Boot format." };
  if (entries.every((e) => e.source === "text")) {
    return { ok: false, error: "No line matched a known log format. Try JSON lines, logfmt (key=value) or the Spring Boot console format." };
  }

  const minRank = level === "all" ? -1 : LEVEL_ORDER.indexOf(level.toUpperCase());
  const traceQuery = trace.trim().toLowerCase();
  const shown = entries.filter((e) => {
    if (minRank >= 0 && !(e.level && LEVEL_ORDER.indexOf(e.level) >= minRank)) return false;
    if (traceQuery && !e.traceId?.toLowerCase().includes(traceQuery)) return false;
    return true;
  });

  const sources = countBy(entries.map((e) => SOURCE_LABELS[e.source]))
    .map(([s, n]) => `${n} ${s}`)
    .join(", ");
  const levels = countBy(entries.map((e) => e.level))
    .sort((a, b) => LEVEL_ORDER.indexOf(b[0]) - LEVEL_ORDER.indexOf(a[0]))
    .map(([l, n]) => `${l} ${n}`)
    .join(", ");
  const traces = new Set(entries.map((e) => e.traceId).filter(Boolean)).size;
  const summary = [
    `Parsed ${plural(entries.length, "entry", "entries")} (${sources}).`,
    levels && `Levels: ${levels}.`,
    traces ? `Distinct trace IDs: ${traces}.` : "",
    shown.length !== entries.length ? `Showing ${shown.length} after filters.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const text =
    output === "json"
      ? JSON.stringify(shown.map(({ fields, ...rest }) => (Object.keys(fields).length ? { ...rest, fields } : rest)), null, 2)
      : shown.length
        ? shown.map(tableLine).join("\n")
        : "No entries match the filters.";
  return { ok: true, output: text, message: summary };
}
