import { describe, expect, it } from "vitest";
import { decodeJwt, relativeTime } from "@/features/tools/security/jwt";
import { base64UrlEncodeText } from "@/lib/base64";

const token = (header: unknown, payload: unknown, signature = "sig") =>
  [base64UrlEncodeText(JSON.stringify(header)), base64UrlEncodeText(JSON.stringify(payload)), signature].join(".");

const IAT = 1767225600; // 2026-01-01T00:00:00Z
const EXP = IAT + 3600;
const NOW = (IAT + 1800) * 1000; // 30 minutes after issue

function decoded(result: ReturnType<typeof decodeJwt>) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe("decodeJwt", () => {
  const sample = token({ alg: "HS256", typ: "JWT" }, { sub: "user-1042", iat: IAT, exp: EXP });

  it("decodes the header and payload as formatted JSON", () => {
    const { output } = decoded(decodeJwt(sample, NOW));
    expect(output).toContain('Header\n{\n  "alg": "HS256",\n  "typ": "JWT"\n}');
    expect(output).toContain('"sub": "user-1042"');
  });

  it("explains time claims relative to now", () => {
    const result = decoded(decodeJwt(sample, NOW));
    expect(result.output).toContain("Issued at (iat): 2026-01-01T00:00:00.000Z (30 minutes ago)");
    expect(result.output).toContain("Expires (exp): 2026-01-01T01:00:00.000Z (in 30 minutes)");
    expect(result.message).toBe("Decoded. This token expires in 30 minutes.");
  });

  it("says when a token has expired or is not valid yet", () => {
    expect(decoded(decodeJwt(sample, (EXP + 3 * 86400) * 1000)).message).toBe(
      "Decoded. This token expired 3 days ago.",
    );
    const future = token({ alg: "HS256" }, { nbf: IAT + 7200 + 1800, exp: IAT + 86400 });
    expect(decoded(decodeJwt(future, NOW)).message).toContain("It is not valid yet; it becomes valid in 2 hours.");
  });

  it("always states that the signature is not verified", () => {
    expect(decoded(decodeJwt(sample, NOW)).output).toContain("Present, not verified.");
  });

  it('warns about unsigned "alg: none" tokens', () => {
    const result = decoded(decodeJwt(token({ alg: "none" }, { admin: true }, ""), NOW));
    expect(result.output).toContain("Missing.");
    expect(result.message).toContain('alg is "none"');
    expect(result.message).toContain("no expiry");
  });

  it('accepts a "Bearer " prefix and surrounding whitespace', () => {
    expect(decodeJwt(`  Bearer ${sample}\n`, NOW).ok).toBe(true);
  });

  it("shows non-JSON payloads as text", () => {
    const raw = `${base64UrlEncodeText('{"alg":"HS256"}')}.${base64UrlEncodeText("plain text payload")}.sig`;
    expect(decoded(decodeJwt(raw, NOW)).output).toContain("Payload\nplain text payload");
  });

  it("explains malformed tokens", () => {
    const cases: [string, RegExp][] = [
      ["only.two", /three parts.*has 2/],
      ["a.b.c.d.e", /encrypted JWT \(JWE\)/],
      ["!!!.e30.sig", /header is not valid Base64URL/],
      [`${base64UrlEncodeText("not json")}.e30.sig`, /header is not valid JSON/],
      [`${base64UrlEncodeText("[1]")}.e30.sig`, /header must be a JSON object/],
    ];
    for (const [input, message] of cases) {
      const result = decodeJwt(input, NOW);
      expect(!result.ok && result.error).toMatch(message);
    }
  });
});

describe("relativeTime", () => {
  it("picks the largest sensible unit", () => {
    expect(relativeTime(NOW + 90_000, NOW)).toBe("in 2 minutes");
    expect(relativeTime(NOW - 5 * 3_600_000, NOW)).toBe("5 hours ago");
    expect(relativeTime(NOW, NOW)).toBe("now");
  });
});
