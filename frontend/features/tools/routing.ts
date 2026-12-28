import { getToolBySlug } from "./registry";

export type ToolRouteDecision =
  | { kind: "ok" }
  | { kind: "redirect"; location: string }
  | { kind: "not-found" };

/**
 * Decides how to serve /tools/:slug before rendering, so unknown tools get a real 404
 * (Cache Components would otherwise stream a 200 with noindex) and alternate casing
 * gets a permanent redirect to the canonical lowercase URL.
 */
export function decideToolRoute(pathname: string): ToolRouteDecision {
  const match = /^\/tools\/([^/]+)\/?$/.exec(pathname);
  if (!match) return { kind: "ok" };

  let slug: string;
  try {
    slug = decodeURIComponent(match[1]);
  } catch {
    return { kind: "not-found" };
  }

  if (getToolBySlug(slug)) return { kind: "ok" };
  const lower = slug.toLowerCase();
  if (getToolBySlug(lower)) return { kind: "redirect", location: `/tools/${lower}` };
  return { kind: "not-found" };
}
