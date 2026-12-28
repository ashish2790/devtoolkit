export const TOOL_CATEGORY_IDS = [
  "json",
  "api",
  "java",
  "spring-boot",
  "sql",
  "microservices",
  "encoding",
  "text",
  "security",
  "date-time",
] as const;

export type ToolCategoryId = (typeof TOOL_CATEGORY_IDS)[number];

export type ToolCategory = {
  id: ToolCategoryId;
  name: string;
  description: string;
};

export type ToolAccess = "free" | "premium" | "freemium";
export type ToolExecution = "browser" | "server";

/**
 * Discovery metadata for a tool. Task 4 adds the lazy-loaded implementation,
 * Task 8 adds SEO metadata and related tools.
 */
export type ToolMeta = {
  id: string;
  slug: string;
  name: string;
  category: ToolCategoryId;
  description: string;
  keywords: string[];
  access: ToolAccess;
  execution: ToolExecution;
  featured?: boolean;
};
