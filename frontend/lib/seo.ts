import type { Metadata } from "next";
import { SITE_NAME } from "./site";

type PageSeo = {
  /** Page title without the " | DevToolkit" suffix, or the full title when absoluteTitle is set. */
  title: string;
  absoluteTitle?: boolean;
  description: string;
  /** Site path such as "/tools/json-formatter". Becomes the canonical URL. */
  path: string;
  index?: boolean;
};

/**
 * Metadata for one page. Next.js replaces nested objects such as openGraph instead of
 * merging them with the layout's, so every page builds the complete object here.
 */
export function pageMetadata({ title, absoluteTitle, description, path, index = true }: PageSeo): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: fullTitle,
      description,
    },
    twitter: { card: "summary", title: fullTitle, description },
    // Pages without a working tool stay out of search until they are useful.
    robots: index ? undefined : { index: false, follow: true },
  };
}
