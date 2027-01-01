import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { HomeExplorer } from "@/features/tools/components/home-explorer";
import { websiteJsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/seo";

const DESCRIPTION =
  "Free developer tools for JSON, YAML, Base64, JWT, regex, Java, Spring Boot, SQL and microservices. Free tools process your data locally in the browser.";

// The canonical "/" keeps search and category filters from creating separate indexable URLs.
export const metadata: Metadata = pageMetadata({
  title: "DevToolkit: developer tools that run in your browser",
  absoluteTitle: true,
  description: DESCRIPTION,
  path: "/",
});

export default function Home() {
  return (
    <>
      <JsonLd data={websiteJsonLd(DESCRIPTION)} />
      <HomeExplorer
        hero={
          <>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Developer tools that run in your browser
            </h1>
            <p className="text-lg text-muted-foreground">
              Format, validate, convert and inspect JSON, encodings, tokens, timestamps and more. Free
              tools process your data locally.
            </p>
          </>
        }
      />
    </>
  );
}
