import type { MetadataRoute } from "next";
import { isImplemented } from "@/features/tools/implemented";
import { TOOLS, toolHref } from "@/features/tools/registry";
import { absoluteUrl } from "@/lib/site";

/**
 * Home page plus every published tool page, built from the registry.
 * lastModified is omitted on purpose: without a real edit date it would only be noise,
 * and new Date() would make the sitemap render on every request under Cache Components.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...TOOLS.filter((tool) => isImplemented(tool.id)).map((tool) => ({
      url: absoluteUrl(toolHref(tool)),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
