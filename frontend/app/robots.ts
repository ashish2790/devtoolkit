import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Development-only page; it returns 404 in production builds anyway.
      disallow: ["/design-system"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
