export type RegexRequest = { pattern: string; flags: string; text: string };

export type RegexMatch = {
  index: number;
  end: number;
  value: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
};

export type RegexResult =
  | { ok: true; matches: RegexMatch[]; truncated: boolean }
  | { ok: false; error: string };

export const MAX_MATCHES = 1000;
export const MAX_PATTERN_LENGTH = 1000;
export const MAX_TEXT_LENGTH = 200_000;

export function validateFlags(flags: string): string | null {
  if (!/^[dgimsuvy]*$/.test(flags)) return "Flags can only contain d, g, i, m, s, u, v and y.";
  if (new Set(flags).size !== flags.length) return "Each flag can only be used once.";
  if (flags.includes("u") && flags.includes("v")) return "The u and v flags cannot be used together.";
  return null;
}

function cleanError(message: string): string {
  // V8: "Invalid regular expression: /(/: Unterminated group". Drop the echoed pattern.
  return message.replace(/^Invalid regular expression: \/[\s\S]*\/[a-z]*: /, "").trim() || "Invalid pattern.";
}

/**
 * Runs a JavaScript regular expression. Intended to run inside a Web Worker,
 * because a pathological pattern can backtrack for a very long time.
 */
export function executeRegex({ pattern, flags, text }: RegexRequest): RegexResult {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return { ok: false, error: `The pattern is longer than ${MAX_PATTERN_LENGTH} characters.` };
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return { ok: false, error: `The test text is longer than ${MAX_TEXT_LENGTH.toLocaleString("en-US")} characters.` };
  }
  const flagError = validateFlags(flags);
  if (flagError) return { ok: false, error: flagError };

  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch (e) {
    return { ok: false, error: `Invalid pattern: ${cleanError(e instanceof Error ? e.message : String(e))}` };
  }

  const matches: RegexMatch[] = [];
  const toMatch = (m: RegExpExecArray): RegexMatch => ({
    index: m.index,
    end: m.index + m[0].length,
    value: m[0],
    groups: m.slice(1),
    named: m.groups ? { ...m.groups } : {},
  });

  if (!re.global) {
    const m = re.exec(text);
    return { ok: true, matches: m ? [toMatch(m)] : [], truncated: false };
  }

  const unicode = re.unicode || re.unicodeSets;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    matches.push(toMatch(m));
    if (matches.length >= MAX_MATCHES) return { ok: true, matches, truncated: true };
    if (m[0] === "") {
      // Avoid an infinite loop on empty matches; step over a whole code point in unicode mode.
      const code = text.codePointAt(re.lastIndex);
      re.lastIndex += unicode && code !== undefined && code > 0xffff ? 2 : 1;
    }
  }
  return { ok: true, matches, truncated: false };
}
