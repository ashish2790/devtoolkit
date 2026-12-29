import { createHash, webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashText, type HashOptions } from "@/features/tools/security/hash";

const subtle = webcrypto.subtle as unknown as SubtleCrypto;
const hash = (input: string, options: Partial<HashOptions> = {}) =>
  hashText(input, { algorithm: "SHA-256", encoding: "hex", ...options }, subtle);

async function out(promise: ReturnType<typeof hashText>): Promise<string> {
  const result = await promise;
  if (!result.ok) throw new Error(result.error);
  return result.output;
}

describe("hashText", () => {
  it("matches the published SHA test vectors for 'abc'", async () => {
    expect(await out(hash("abc", { algorithm: "SHA-1" }))).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(await out(hash("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("hashes UTF-8 bytes exactly, including whitespace", async () => {
    for (const text of ["héllo 👋", "trailing newline\n", " spaced "]) {
      expect(await out(hash(text, { algorithm: "SHA-512" }))).toBe(
        createHash("sha512").update(text, "utf8").digest("hex"),
      );
    }
  });

  it("outputs Base64 when requested", async () => {
    expect(await out(hash("abc", { encoding: "base64" }))).toBe(
      createHash("sha256").update("abc").digest("base64"),
    );
  });

  it("lists every algorithm when 'all' is selected", async () => {
    const lines = (await out(hash("abc", { algorithm: "all" }))).split("\n");
    expect(lines.map((l) => l.split(":")[0])).toEqual(["SHA-1", "SHA-256", "SHA-384", "SHA-512"]);
    expect(lines[2]).toBe(`SHA-384: ${createHash("sha384").update("abc").digest("hex")}`);
  });

  it("explains when Web Crypto is unavailable", async () => {
    const result = await hashText("abc", { algorithm: "SHA-256", encoding: "hex" }, null);
    expect(!result.ok && result.error).toMatch(/Web Crypto/);
  });
});
