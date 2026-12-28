import { CATEGORIES } from "./categories";
import { TOOLS } from "./tools";
import type { ToolCategory, ToolCategoryId, ToolMeta } from "./types";

export * from "./types";
export { CATEGORIES, TOOLS };

const toolsById = new Map(TOOLS.map((t) => [t.id, t]));
const toolsBySlug = new Map(TOOLS.map((t) => [t.slug, t]));
const categoriesById = new Map(CATEGORIES.map((c) => [c.id, c]));

export function getToolById(id: string): ToolMeta | undefined {
  return toolsById.get(id);
}

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return toolsBySlug.get(slug);
}

export function getCategory(id: ToolCategoryId): ToolCategory {
  const category = categoriesById.get(id);
  if (!category) throw new Error(`Unknown tool category: ${id}`);
  return category;
}

export function toolHref(tool: Pick<ToolMeta, "slug">): string {
  return `/tools/${tool.slug}`;
}

export function getFeaturedTools(): ToolMeta[] {
  return TOOLS.filter((t) => t.featured);
}

/** Categories that currently contain at least one tool, in display order. */
export function getActiveCategories(): { category: ToolCategory; count: number }[] {
  return CATEGORIES.map((category) => ({
    category,
    count: TOOLS.filter((t) => t.category === category.id).length,
  })).filter((c) => c.count > 0);
}

/**
 * Same-category tools first, then featured tools, excluding the tool itself.
 * Task 8 can replace this with curated related tools per entry.
 */
export function getRelatedTools(tool: ToolMeta, limit = 4): ToolMeta[] {
  const sameCategory = TOOLS.filter((t) => t.category === tool.category && t.id !== tool.id);
  const featured = TOOLS.filter((t) => t.featured && t.category !== tool.category && t.id !== tool.id);
  return [...sameCategory, ...featured].slice(0, limit);
}

/** Resolves stored IDs to tools, dropping any that no longer exist. */
export function resolveToolIds(ids: readonly string[]): ToolMeta[] {
  return ids.map((id) => toolsById.get(id)).filter((t): t is ToolMeta => t !== undefined);
}
