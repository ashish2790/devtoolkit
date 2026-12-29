/**
 * Tool IDs that have a working implementation in implementations.tsx.
 * Kept in a plain module so Server Components (page metadata, sitemap) can read it.
 * tests/tools/implementations.test.ts keeps this in sync with the implementation map.
 */
export const IMPLEMENTED_TOOL_IDS: readonly string[] = [
  "json-formatter",
  "json-validator",
  "json-minifier",
  "json-to-csv",
  "csv-to-json",
  "yaml-json",
];

export function isImplemented(id: string): boolean {
  return IMPLEMENTED_TOOL_IDS.includes(id);
}
