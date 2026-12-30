import { bytesToHex } from "@/lib/base64";
import { uuidV4, uuidV7 } from "../text/uuid";

export type CorrelationFormat = "traceparent" | "uuid-v4" | "uuid-v7" | "b3";
export type CorrelationOptions = { format: CorrelationFormat; count: number; sampled: boolean; withHeader: boolean };

export const MAX_CORRELATION_COUNT = 500;

type RandomBytes = (length: number) => Uint8Array;
const secureRandom: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

/** Random non-zero bytes: W3C Trace Context treats all-zero trace and span IDs as invalid. */
function nonZero(length: number, random: RandomBytes): string {
  for (;;) {
    const bytes = random(length);
    if (bytes.some((b) => b !== 0)) return bytesToHex(bytes);
  }
}

export const HEADER_NAMES: Record<CorrelationFormat, string> = {
  traceparent: "traceparent",
  "uuid-v4": "X-Correlation-ID",
  "uuid-v7": "X-Correlation-ID",
  b3: "b3",
};

export function generateCorrelationId(
  format: CorrelationFormat,
  sampled: boolean,
  random: RandomBytes = secureRandom,
  now: () => number = Date.now,
): string {
  switch (format) {
    case "traceparent":
      // version 00, 16-byte trace ID, 8-byte parent span ID, flags (01 = sampled)
      return `00-${nonZero(16, random)}-${nonZero(8, random)}-${sampled ? "01" : "00"}`;
    case "b3":
      // Zipkin single-header format: traceId-spanId-sampled
      return `${nonZero(16, random)}-${nonZero(8, random)}-${sampled ? "1" : "0"}`;
    case "uuid-v4":
      return uuidV4(random(16));
    case "uuid-v7":
      return uuidV7(now(), random(16));
  }
}

export function generateCorrelationIds(
  { format, count, sampled, withHeader }: CorrelationOptions,
  random: RandomBytes = secureRandom,
  now: () => number = Date.now,
): string[] {
  return Array.from({ length: count }, () => {
    const id = generateCorrelationId(format, sampled, random, now);
    return withHeader ? `${HEADER_NAMES[format]}: ${id}` : id;
  });
}

const TRACEPARENT = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/;

/** Validates a traceparent header value against W3C Trace Context level 1. */
export function parseTraceparent(
  raw: string,
): { ok: true; version: string; traceId: string; parentId: string; sampled: boolean } | { ok: false; error: string } {
  const value = raw.trim().replace(/^traceparent\s*:\s*/i, "");
  const m = TRACEPARENT.exec(value);
  if (!m) {
    return /[A-F]/.test(value) && TRACEPARENT.test(value.toLowerCase())
      ? { ok: false, error: "traceparent must use lowercase hex." }
      : { ok: false, error: "Expected 00-<32 hex trace ID>-<16 hex parent ID>-<2 hex flags>." };
  }
  const [, version, traceId, parentId, flags] = m;
  if (version === "ff") return { ok: false, error: "Version ff is invalid." };
  if (/^0+$/.test(traceId)) return { ok: false, error: "The trace ID must not be all zeros." };
  if (/^0+$/.test(parentId)) return { ok: false, error: "The parent ID must not be all zeros." };
  return { ok: true, version, traceId, parentId, sampled: (parseInt(flags, 16) & 1) === 1 };
}
