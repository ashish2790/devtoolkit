import type { ToolResult } from "@/components/tool-shell/types";
import { base64ToBytes, bytesToBase64, toBase64Url, utf8Decode, utf8Encode } from "@/lib/base64";
import { formatBytes } from "@/lib/format";

export type Base64Options = { mode: "encode" | "decode"; urlSafe: boolean };

export function convertBase64(input: string, { mode, urlSafe }: Base64Options): ToolResult {
  if (mode === "encode") {
    const bytes = utf8Encode(input);
    const base64 = bytesToBase64(bytes);
    return {
      ok: true,
      output: urlSafe ? toBase64Url(base64) : base64,
      message: `Encoded ${formatBytes(bytes.length)} of UTF-8 text.`,
    };
  }

  const cleaned = input.trim().replace(/^data:[^,]*;base64,/i, "");
  const bytes = base64ToBytes(cleaned);
  if (!bytes) {
    return {
      ok: false,
      error:
        "This is not valid Base64. Base64 uses A–Z, a–z, 0–9, + and / (or - and _ when URL-safe), with optional = padding.",
    };
  }
  const text = utf8Decode(bytes);
  if (text === null) {
    return {
      ok: false,
      error: `Decoded ${formatBytes(bytes.length)}, but it is not UTF-8 text. The data is probably binary, such as an image or a compressed file.`,
    };
  }
  return { ok: true, output: text, message: `Decoded ${formatBytes(bytes.length)}.` };
}
