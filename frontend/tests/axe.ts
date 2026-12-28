import axe from "axe-core";
import { expect } from "vitest";

/**
 * Runs axe-core against a rendered subtree. Color contrast is skipped because jsdom
 * does not compute styles; tests/design-tokens.test.ts covers contrast instead.
 * "region" is skipped because components are tested outside page landmarks.
 */
export async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, {
    rules: {
      "color-contrast": { enabled: false },
      region: { enabled: false },
    },
  });
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}
