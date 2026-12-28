import { getCategory, type ToolCategoryId, type ToolMeta } from "./registry";

const MAX_QUERY_LENGTH = 100;

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

const byName = (a: ToolMeta, b: ToolMeta) => a.name.localeCompare(b.name);

/** Score one query token against a tool. 0 means no match. */
function scoreToken(tool: ToolMeta, token: string): number {
  const name = normalize(tool.name);
  let best = 0;

  if (name.startsWith(token)) best = 100;
  else if (name.split(/[^a-z0-9]+/).some((word) => word.startsWith(token))) best = 80;
  else if (name.includes(token)) best = 60;

  for (const keyword of tool.keywords) {
    const k = normalize(keyword);
    if (k === token) best = Math.max(best, 50);
    else if (k.startsWith(token)) best = Math.max(best, 40);
    else if (k.includes(token)) best = Math.max(best, 25);
  }

  if (normalize(getCategory(tool.category).name).includes(token) || tool.category.includes(token)) {
    best = Math.max(best, 30);
  }

  if (normalize(tool.description).includes(token)) best = Math.max(best, 10);

  return best;
}

/**
 * Searches by name, keywords, category and description. Every token must match.
 * An empty query returns all tools (optionally within a category) alphabetically.
 */
export function searchTools(
  tools: readonly ToolMeta[],
  query: string,
  { category = null }: { category?: ToolCategoryId | null } = {},
): ToolMeta[] {
  const pool = category ? tools.filter((t) => t.category === category) : [...tools];
  const tokens = normalize(query.slice(0, MAX_QUERY_LENGTH)).split(/\s+/).filter(Boolean);

  if (tokens.length === 0) return pool.sort(byName);

  const scored: { tool: ToolMeta; score: number }[] = [];
  for (const tool of pool) {
    let score = 0;
    let matchesAll = true;
    for (const token of tokens) {
      const s = scoreToken(tool, token);
      if (s === 0) {
        matchesAll = false;
        break;
      }
      score += s;
    }
    if (matchesAll) scored.push({ tool, score });
  }

  return scored.sort((a, b) => b.score - a.score || byName(a.tool, b.tool)).map((s) => s.tool);
}
