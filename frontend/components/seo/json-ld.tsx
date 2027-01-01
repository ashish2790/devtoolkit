import { serializeJsonLd, type JsonLdObject } from "@/lib/json-ld";

/**
 * Structured data for search engines. A plain <script> tag is correct here (not next/script):
 * JSON-LD is data, never executed. Content is escaped by serializeJsonLd.
 */
export function JsonLd({ data }: { data: JsonLdObject }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
