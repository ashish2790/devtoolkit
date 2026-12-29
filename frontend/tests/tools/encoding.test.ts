import { describe, expect, it } from "vitest";
import { convertBase64 } from "@/features/tools/encoding/base64";
import { convertUrl, type UrlOptions } from "@/features/tools/encoding/url";
import { bytesToBase64 } from "@/lib/base64";

const encode64 = (input: string, urlSafe = false) => convertBase64(input, { mode: "encode", urlSafe });
const decode64 = (input: string) => convertBase64(input, { mode: "decode", urlSafe: false });

function out(result: { ok: boolean } & ({ output: string } | { error: string })): string {
  if (!("output" in result)) throw new Error(result.error);
  return result.output;
}

describe("Base64", () => {
  it("encodes UTF-8 text, optionally URL-safe", () => {
    expect(out(encode64("👋 Café"))).toBe("8J+RiyBDYWbDqQ==");
    expect(out(encode64("👋 Café", true))).toBe("8J-RiyBDYWbDqQ");
  });

  it("decodes standard, URL-safe, unpadded and data-URI input", () => {
    expect(out(decode64("8J+RiyBDYWbDqQ=="))).toBe("👋 Café");
    expect(out(decode64("8J-RiyBDYWbDqQ"))).toBe("👋 Café");
    expect(out(decode64("data:text/plain;base64,SGVsbG8="))).toBe("Hello");
  });

  it("explains invalid Base64", () => {
    const result = decode64("not base64!");
    expect(!result.ok && result.error).toMatch(/^This is not valid Base64/);
  });

  it("explains binary data instead of showing garbage", () => {
    const result = decode64(bytesToBase64(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0xff])));
    expect(!result.ok && result.error).toMatch(/not UTF-8 text/);
  });

  it("round-trips", () => {
    const text = 'Line 1\nLine 2 — "quoted" & <tagged> 日本語';
    expect(out(decode64(out(encode64(text))))).toBe(text);
    expect(out(decode64(out(encode64(text, true))))).toBe(text);
  });
});

const url = (input: string, options: Partial<UrlOptions>) =>
  convertUrl(input, { mode: "encode", scope: "component", plusAsSpace: false, ...options });

describe("URL encoding", () => {
  it("encodes query values completely", () => {
    expect(out(url("café & croissants / 50% off", {}))).toBe("caf%C3%A9%20%26%20croissants%20%2F%2050%25%20off");
  });

  it("encodes a full URL while keeping its structure", () => {
    expect(out(url("https://example.com/search?q=spring boot&lang=en", { scope: "uri" }))).toBe(
      "https://example.com/search?q=spring%20boot&lang=en",
    );
  });

  it("decodes, optionally treating + as a space", () => {
    expect(out(url("caf%C3%A9%20%26%20more", { mode: "decode" }))).toBe("café & more");
    expect(out(url("a+b%20c", { mode: "decode" }))).toBe("a+b c");
    expect(out(url("a+b%20c", { mode: "decode", plusAsSpace: true }))).toBe("a b c");
  });

  it("points to malformed percent signs", () => {
    const result = url("100% sure", { mode: "decode" });
    expect(!result.ok && result.error).toBe(
      'Invalid percent-encoding at character 4: "%" must be followed by two hexadecimal digits.',
    );
  });

  it("explains invalid UTF-8 sequences", () => {
    const result = url("%C3%28", { mode: "decode" });
    expect(!result.ok && result.error).toMatch(/not valid UTF-8/);
  });

  it("explains unpaired surrogates when encoding", () => {
    const result = url("\uD800", {});
    expect(!result.ok && result.error).toMatch(/unpaired surrogate/);
  });
});
