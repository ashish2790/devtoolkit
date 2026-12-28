import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function tokens(selectorPattern: RegExp): Record<string, string> {
  const block = css.match(selectorPattern)?.[1];
  if (!block) throw new Error(`Theme block not found: ${selectorPattern}`);
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

const themes = {
  light: tokens(/:root,\s*\[data-theme="light"\]\s*\{([^}]*)\}/),
  dark: tokens(/\[data-theme="dark"\]\s*\{([^}]*)\}/),
};

function luminance(hex: string): number {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`Expected #rrggbb color, got ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum ratio]. 4.5 = WCAG AA text, 3 = non-text UI (1.4.11).
const pairs: [string, string, number][] = [
  ["foreground", "background", 4.5],
  ["card-foreground", "card", 4.5],
  ["popover-foreground", "popover", 4.5],
  ["primary-foreground", "primary", 4.5],
  ["primary", "background", 4.5],
  ["primary", "card", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["muted-foreground", "muted", 4.5],
  ["muted-foreground", "background", 4.5],
  ["muted-foreground", "card", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["destructive-foreground", "destructive", 4.5],
  ["destructive", "background", 4.5],
  ["destructive", "card", 4.5],
  ["success-foreground", "success", 4.5],
  ["ring", "background", 3],
  ["ring", "card", 3],
  ["input", "card", 3],
  ["input", "background", 3],
];

describe("design tokens", () => {
  it("light and dark themes define the same tokens", () => {
    const keys = (t: Record<string, string>) =>
      Object.keys(t).filter((k) => k !== "radius").sort();
    expect(keys(themes.dark)).toEqual(keys(themes.light));
  });

  for (const [name, t] of Object.entries(themes)) {
    describe(`${name} theme contrast`, () => {
      it.each(pairs)("%s on %s meets %s:1", (fg, bg, min) => {
        expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
      });
    });
  }
});
