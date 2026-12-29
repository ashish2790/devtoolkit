import { describe, expect, it } from "vitest";
import { base64ToBytes, bytesToBase64, bytesToHex, toBase64Url, utf8Decode, utf8Encode } from "@/lib/base64";

describe("base64 helpers", () => {
  it("encodes UTF-8 text including emoji", () => {
    expect(bytesToBase64(utf8Encode("Hello"))).toBe("SGVsbG8=");
    expect(bytesToBase64(utf8Encode("Café"))).toBe("Q2Fmw6k=");
    expect(bytesToBase64(utf8Encode("👋"))).toBe("8J+Riw==");
  });

  it("produces URL-safe output", () => {
    expect(toBase64Url("8J+Riw==")).toBe("8J-Riw");
    expect(toBase64Url("a/b+c=")).toBe("a_b-c");
  });

  it("decodes standard and URL-safe input, with or without padding and whitespace", () => {
    for (const input of ["8J+Riw==", "8J-Riw", "8J+R\niw==", " 8J+Riw "]) {
      expect(utf8Decode(base64ToBytes(input)!)).toBe("👋");
    }
  });

  it("rejects invalid characters and impossible lengths", () => {
    expect(base64ToBytes("SGVsbG8@")).toBeNull();
    expect(base64ToBytes("SGVsb")).toBeNull();
    expect(base64ToBytes("SG=VsbG8")).toBeNull();
  });

  it("detects bytes that are not UTF-8", () => {
    expect(utf8Decode(new Uint8Array([0xff, 0xfe, 0x00]))).toBeNull();
  });

  it("round-trips large input", () => {
    const text = "λ data ".repeat(150_000);
    expect(utf8Decode(base64ToBytes(bytesToBase64(utf8Encode(text)))!)).toBe(text);
  });

  it("formats bytes as lowercase hex", () => {
    expect(bytesToHex(new Uint8Array([0, 15, 255]))).toBe("000fff");
  });
});
