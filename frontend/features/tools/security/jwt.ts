import type { ToolResult } from "@/components/tool-shell/types";
import { base64ToBytes, utf8Decode } from "@/lib/base64";
import { relativeTime } from "@/lib/time";

export { relativeTime };

function decodeSegment(segment: string): string | null {
  const bytes = base64ToBytes(segment);
  return bytes ? utf8Decode(bytes) : null;
}

const TIME_CLAIMS: [string, string][] = [
  ["iat", "Issued at"],
  ["nbf", "Not before"],
  ["exp", "Expires"],
];

/**
 * Decodes a JWS-format JWT for inspection. The signature is NOT verified:
 * decoding says nothing about whether the token is authentic.
 */
export function decodeJwt(input: string, nowMs: number): ToolResult {
  const token = input.trim().replace(/^Bearer\s+/i, "");
  const parts = token.split(".");

  if (parts.length === 5) {
    return {
      ok: false,
      error: "This is an encrypted JWT (JWE). Its payload cannot be read without the decryption key.",
    };
  }
  if (parts.length !== 3) {
    return {
      ok: false,
      error: `A JWT has three parts separated by dots (header.payload.signature). This input has ${parts.length}.`,
    };
  }

  const [rawHeader, rawPayload, signature] = parts;
  const headerText = decodeSegment(rawHeader);
  if (headerText === null) return { ok: false, error: "The header is not valid Base64URL-encoded text." };

  let header: unknown;
  try {
    header = JSON.parse(headerText);
  } catch {
    return { ok: false, error: "The header is not valid JSON." };
  }
  if (header === null || typeof header !== "object" || Array.isArray(header)) {
    return { ok: false, error: "The header must be a JSON object." };
  }

  const payloadText = decodeSegment(rawPayload);
  if (payloadText === null) return { ok: false, error: "The payload is not valid Base64URL-encoded text." };

  let payload: unknown = payloadText;
  try {
    payload = JSON.parse(payloadText);
  } catch {
    // JWS payloads may be arbitrary text; show it as-is.
  }

  const sections = [
    "Header",
    JSON.stringify(header, null, 2),
    "",
    "Payload",
    typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
  ];

  const claims = payload !== null && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
  const timeLines = TIME_CLAIMS.flatMap(([claim, label]) => {
    const value = claims[claim];
    if (typeof value !== "number" || !Number.isFinite(value)) return [];
    const ms = value * 1000;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return [];
    return [`${label} (${claim}): ${date.toISOString()} (${relativeTime(ms, nowMs)})`];
  });
  if (timeLines.length) sections.push("", "Time claims", ...timeLines);

  const alg = (header as Record<string, unknown>).alg;
  const warnings: string[] = [];
  if (typeof alg === "string" && alg.toLowerCase() === "none") {
    warnings.push('Warning: alg is "none", so this token is unsigned.');
  }
  sections.push(
    "",
    "Signature",
    signature ? "Present, not verified. Decoding does not prove the token is authentic." : "Missing.",
    ...warnings,
  );

  let message = "Decoded.";
  const exp = claims.exp;
  const nbf = claims.nbf;
  if (typeof exp === "number") {
    message += exp * 1000 <= nowMs
      ? ` This token expired ${relativeTime(exp * 1000, nowMs)}.`
      : ` This token expires ${relativeTime(exp * 1000, nowMs)}.`;
  } else {
    message += " This token has no expiry (exp) claim.";
  }
  if (typeof nbf === "number" && nbf * 1000 > nowMs) {
    message += ` It is not valid yet; it becomes valid ${relativeTime(nbf * 1000, nowMs)}.`;
  }
  if (warnings.length) message += ` ${warnings.join(" ")}`;

  return { ok: true, output: sections.join("\n"), message };
}
