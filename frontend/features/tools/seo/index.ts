import { DATA_FORMAT_CONTENT } from "./content/data-formats";
import { JAVA_API_SQL_CONTENT } from "./content/java-api-sql";
import type { ToolContent } from "./types";

export type { ToolContent, ToolFaq } from "./types";

/** Landing-page text for each tool, keyed by registry ID. tests/seo/tool-content.test.ts checks coverage. */
export const TOOL_CONTENT: Readonly<Record<string, ToolContent>> = {
  ...DATA_FORMAT_CONTENT,
  ...JAVA_API_SQL_CONTENT,
};

export function getToolContent(id: string): ToolContent | undefined {
  return TOOL_CONTENT[id];
}
