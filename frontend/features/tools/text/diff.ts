import { createTwoFilesPatch, diffLines } from "diff";

/** ignoreWhitespace (jsdiff) ignores leading and trailing whitespace on each line, not spaces within it. */
export type DiffOptions = { ignoreWhitespace: boolean };

export type DiffRow = {
  kind: "equal" | "removed" | "added" | "changed";
  oldNo: number | null;
  oldText: string | null;
  newNo: number | null;
  newText: string | null;
};

export type DiffComputation =
  | { ok: true; rows: DiffRow[]; added: number; removed: number; unchanged: number; patch: string }
  | { ok: false; error: string };

export const MAX_DIFF_INPUT = 200_000;
export const DIFF_TIMEOUT_MS = 2000;

const splitLines = (value: string) => value.replace(/\n$/, "").split("\n");

/**
 * Line diff for side-by-side display. A removed block followed by an added block is paired
 * line by line as "changed" rows; leftovers become one-sided rows.
 */
export function computeDiff(original: string, changed: string, options: DiffOptions): DiffComputation {
  if (original.length > MAX_DIFF_INPUT || changed.length > MAX_DIFF_INPUT) {
    return {
      ok: false,
      error: `Each text can be at most ${MAX_DIFF_INPUT.toLocaleString("en-US")} characters.`,
    };
  }

  const changes = diffLines(original, changed, {
    ignoreWhitespace: options.ignoreWhitespace,
    stripTrailingCr: true,
    ignoreNewlineAtEof: true,
    timeout: DIFF_TIMEOUT_MS,
  });
  if (!changes) {
    return {
      ok: false,
      error: "These texts have too many differences to compare quickly. Try comparing smaller sections.",
    };
  }

  const rows: DiffRow[] = [];
  let oldNo = 1;
  let newNo = 1;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  for (let i = 0; i < changes.length; i++) {
    const change = changes[i];
    const lines = splitLines(change.value);

    if (change.removed && changes[i + 1]?.added) {
      const addedLines = splitLines(changes[i + 1].value);
      for (let k = 0; k < Math.max(lines.length, addedLines.length); k++) {
        const o = lines[k];
        const n = addedLines[k];
        rows.push({
          kind: o !== undefined && n !== undefined ? "changed" : o !== undefined ? "removed" : "added",
          oldNo: o !== undefined ? oldNo++ : null,
          oldText: o ?? null,
          newNo: n !== undefined ? newNo++ : null,
          newText: n ?? null,
        });
      }
      removed += lines.length;
      added += addedLines.length;
      i++;
    } else if (change.removed) {
      for (const line of lines) rows.push({ kind: "removed", oldNo: oldNo++, oldText: line, newNo: null, newText: null });
      removed += lines.length;
    } else if (change.added) {
      for (const line of lines) rows.push({ kind: "added", oldNo: null, oldText: null, newNo: newNo++, newText: line });
      added += lines.length;
    } else {
      for (const line of lines) rows.push({ kind: "equal", oldNo: oldNo++, oldText: line, newNo: newNo++, newText: line });
      unchanged += lines.length;
    }
  }

  const patch = createTwoFilesPatch("original.txt", "changed.txt", original, changed, undefined, undefined, {
    context: 3,
    ignoreWhitespace: options.ignoreWhitespace,
    stripTrailingCr: true,
  });

  return { ok: true, rows, added, removed, unchanged, patch };
}
