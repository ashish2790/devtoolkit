import { describe, expect, it } from "vitest";
import { generateUuids, uuidV4, uuidV7, validateCount } from "@/features/tools/text/uuid";

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const fixed = (byte: number) => () => new Uint8Array(16).fill(byte);

describe("UUID generation", () => {
  it("sets the version and variant bits for v4", () => {
    expect(uuidV4(new Uint8Array(16).fill(0xff))).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
    expect(uuidV4(new Uint8Array(16))).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("puts the 48-bit millisecond timestamp first for v7", () => {
    expect(uuidV7(0x0189abcdef01, new Uint8Array(16))).toBe("0189abcd-ef01-7000-8000-000000000000");
  });

  it("produces v7 UUIDs that sort by creation time", () => {
    let t = 1_767_225_600_000;
    const ids = generateUuids({ count: 50, version: "v7", uppercase: false, hyphens: true }, undefined, () => t++);
    expect(ids.every((id) => V7.test(id))).toBe(true);
    expect([...ids].sort()).toEqual(ids);
  });

  it("applies uppercase and no-hyphen formats", () => {
    const [id] = generateUuids({ count: 1, version: "v4", uppercase: true, hyphens: false }, fixed(0xab));
    expect(id).toBe("ABABABABABAB4BABABABABABABABABAB");
  });

  it("generates unique, valid v4 UUIDs with the secure random source", () => {
    const ids = generateUuids({ count: 1000, version: "v4", uppercase: false, hyphens: true });
    expect(new Set(ids).size).toBe(1000);
    expect(ids.every((id) => V4.test(id))).toBe(true);
  });

  it("validates the requested count", () => {
    expect(validateCount("25")).toEqual({ ok: true, count: 25 });
    for (const bad of ["0", "1001", "-3", "2.5", "abc", ""]) expect(validateCount(bad).ok).toBe(false);
  });
});
