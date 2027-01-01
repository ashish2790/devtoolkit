import { absoluteUrl, SITE_NAME, siteUrl } from "./site";

type JsonLdValue = string | number | boolean | null | JsonLdValue[] | { [key: string]: JsonLdValue };
export type JsonLdObject = { [key: string]: JsonLdValue };

/**
 * Serializes structured data for a <script type="application/ld+json"> tag.
 * JSON.stringify alone would let "</script>" in a value close the tag early, so
 * <, > and & are escaped, along with U+2028 and U+2029, which older parsers treat as line breaks.
 */
export function serializeJsonLd(data: JsonLdObject): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export type Crumb = { name: string; path: string };

/** schema.org BreadcrumbList. Must list the same items as the visible breadcrumbs. */
export function breadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

/** schema.org WebApplication for a tool page. Offers are only claimed for tools that are actually free. */
export function webApplicationJsonLd(tool: { name: string; description: string; path: string; free: boolean }): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool.name,
    description: tool.description,
    url: absoluteUrl(tool.path),
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript and a modern web browser.",
    isAccessibleForFree: tool.free,
    ...(tool.free ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } } : {}),
    publisher: { "@type": "Organization", name: SITE_NAME, url: `${siteUrl()}/` },
  };
}

/** schema.org WebSite for the home page. */
export function websiteJsonLd(description: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${siteUrl()}/`,
    description,
  };
}
