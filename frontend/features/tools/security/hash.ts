import type { ToolResult } from "@/components/tool-shell/types";
import { bytesToBase64, bytesToHex } from "@/lib/base64";
import { formatBytes } from "@/lib/format";

export const HASH_ALGORITHMS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number];

export type HashOptions = {
  algorithm: HashAlgorithm | "all";
  encoding: "hex" | "base64";
};

/** Hashes UTF-8 text with Web Crypto. Asynchronous by nature, so the shell shows a busy state. */
export async function hashText(
  input: string,
  { algorithm, encoding }: HashOptions,
  subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null,
): Promise<ToolResult> {
  if (!subtle) {
    return {
      ok: false,
      error: "This browser does not provide the Web Crypto API needed for hashing. Use a current browser over HTTPS.",
    };
  }

  const data = new TextEncoder().encode(input);
  const algorithms = algorithm === "all" ? HASH_ALGORITHMS : [algorithm];
  const digests = await Promise.all(algorithms.map((a) => subtle.digest(a, data)));
  const encoded = digests.map((d) => (encoding === "hex" ? bytesToHex(new Uint8Array(d)) : bytesToBase64(new Uint8Array(d))));

  return {
    ok: true,
    output: algorithms.length === 1 ? encoded[0] : algorithms.map((a, i) => `${a}: ${encoded[i]}`).join("\n"),
    message: `Hashed ${formatBytes(data.length)} of UTF-8 text.`,
  };
}
