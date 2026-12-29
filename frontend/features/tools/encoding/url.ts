import type { ToolResult } from "@/components/tool-shell/types";

export type UrlOptions = {
  mode: "encode" | "decode";
  /** "component" encodes everything reserved (query values); "uri" keeps URL structure like :/?#&=. */
  scope: "component" | "uri";
  /** Form-encoded data (application/x-www-form-urlencoded) uses + for spaces. */
  plusAsSpace: boolean;
};

export function convertUrl(input: string, { mode, scope, plusAsSpace }: UrlOptions): ToolResult {
  if (mode === "encode") {
    try {
      const output = scope === "component" ? encodeURIComponent(input) : encodeURI(input);
      return { ok: true, output, message: "Encoded." };
    } catch {
      return { ok: false, error: "The input contains an unpaired surrogate character that cannot be encoded." };
    }
  }

  const source = plusAsSpace ? input.replace(/\+/g, " ") : input;
  try {
    return { ok: true, output: decodeURIComponent(source), message: "Decoded." };
  } catch {
    const bad = /%(?![0-9A-Fa-f]{2})/.exec(source);
    return {
      ok: false,
      error: bad
        ? `Invalid percent-encoding at character ${bad.index + 1}: "%" must be followed by two hexadecimal digits.`
        : "The input contains a percent-encoded sequence that is not valid UTF-8.",
    };
  }
}
