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
  "xml-formatter",
  "base64",
  "url-encoder",
  "jwt-inspector",
  "hash-generator",
  "uuid",
  "regex-tester",
  "timestamp",
  "diff",
  "java-formatter",
  "java-to-json",
  "lombok",
  "stacktrace",
  "spring-properties",
  "cron",
  "maven",
  "gradle",
  "http-status",
  "sql-formatter",
  "sql-insert",
  "sql-explain",
  "curl-builder",
  "header-parser",
  "openapi-viewer",
  "log-parser",
  "correlation-id",
];

export function isImplemented(id: string): boolean {
  return IMPLEMENTED_TOOL_IDS.includes(id);
}
