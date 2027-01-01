export const SITE_NAME = "DevToolkit";

const DEV_FALLBACK = "http://localhost:3000";

/**
 * Public origin used for canonical URLs, the sitemap and structured data.
 * Set NEXT_PUBLIC_SITE_URL (no trailing slash) for every deployed build; Task 14 chooses the domain.
 */
export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEV_FALLBACK;
  try {
    return new URL(raw).origin;
  } catch {
    return DEV_FALLBACK;
  }
}

/** Absolute URL for a site path such as "/tools/json-formatter". */
export function absoluteUrl(path: string): string {
  return new URL(path, `${siteUrl()}/`).toString();
}
