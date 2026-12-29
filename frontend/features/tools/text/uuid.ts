export type UuidVersion = "v4" | "v7";

export type UuidOptions = {
  count: number;
  version: UuidVersion;
  uppercase: boolean;
  hyphens: boolean;
};

export const MAX_UUID_COUNT = 1000;

type RandomBytes = (length: number) => Uint8Array;

const secureRandom: RandomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

function format(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** RFC 9562 version 4: 122 random bits. */
export function uuidV4(random: Uint8Array): string {
  const b = Uint8Array.from(random.subarray(0, 16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return format(b);
}

/** RFC 9562 version 7: 48-bit Unix milliseconds, then random bits. Sorts by creation time. */
export function uuidV7(nowMs: number, random: Uint8Array): string {
  const b = Uint8Array.from(random.subarray(0, 16));
  for (let i = 0; i < 6; i++) b[i] = Math.floor(nowMs / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  return format(b);
}

export function validateCount(raw: string): { ok: true; count: number } | { ok: false; error: string } {
  const count = Number(raw);
  if (!/^\d+$/.test(raw.trim()) || !Number.isInteger(count) || count < 1 || count > MAX_UUID_COUNT) {
    return { ok: false, error: `Enter a whole number from 1 to ${MAX_UUID_COUNT}.` };
  }
  return { ok: true, count };
}

export function generateUuids(
  { count, version, uppercase, hyphens }: UuidOptions,
  random: RandomBytes = secureRandom,
  now: () => number = Date.now,
): string[] {
  return Array.from({ length: count }, () => {
    let id = version === "v7" ? uuidV7(now(), random(16)) : uuidV4(random(16));
    if (!hyphens) id = id.replace(/-/g, "");
    return uppercase ? id.toUpperCase() : id;
  });
}
