// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { generateMetadata, generateStaticParams } from "@/app/tools/[slug]/page";
import { metadata as homeMetadata } from "@/app/page";
import { isImplemented } from "@/features/tools/implemented";
import { TOOLS } from "@/features/tools/registry";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, siteUrl } from "@/lib/site";

afterEach(() => vi.unstubAllEnvs());

const toolMetadata = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) } as never);

describe("site URL", () => {
  it("falls back to localhost and normalizes the configured origin", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example/");
    expect(siteUrl()).toBe("https://devtoolkit.example");
    expect(absoluteUrl("/tools/json-formatter")).toBe("https://devtoolkit.example/tools/json-formatter");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "not a url");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("sitemap.xml", () => {
  it("lists the home page and every published tool once, with absolute URLs", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example");
    const urls = sitemap().map((e) => e.url);
    const published = TOOLS.filter((t) => isImplemented(t.id));

    expect(urls[0]).toBe("https://devtoolkit.example/");
    expect(urls).toHaveLength(published.length + 1);
    expect(new Set(urls).size).toBe(urls.length);
    for (const tool of published) expect(urls).toContain(`https://devtoolkit.example/tools/${tool.slug}`);
    for (const url of urls) expect(url).toMatch(/^https:\/\/devtoolkit\.example\/(tools\/[a-z0-9-]+)?$/);
  });

  it("matches the statically generated tool routes", () => {
    const routes = generateStaticParams().map((p) => p.slug);
    const inSitemap = sitemap()
      .slice(1)
      .map((e) => e.url.split("/tools/")[1]);
    expect(inSitemap.sort()).toEqual(routes.filter((slug) => isImplemented(TOOLS.find((t) => t.slug === slug)!.id)).sort());
  });
});

describe("robots.txt", () => {
  it("allows crawling, hides the design system page and points at the sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example");
    const r = robots();
    expect(r.rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/design-system"] });
    expect(r.sitemap).toBe("https://devtoolkit.example/sitemap.xml");
  });
});

describe("page metadata", () => {
  it("builds canonical, Open Graph and Twitter metadata together", () => {
    const m = pageMetadata({ title: "JSON Formatter", description: "Formats JSON.", path: "/tools/json-formatter" });
    expect(m.title).toBe("JSON Formatter");
    expect(m.alternates).toEqual({ canonical: "/tools/json-formatter" });
    expect(m.openGraph).toMatchObject({
      siteName: "DevToolkit",
      url: "/tools/json-formatter",
      title: "JSON Formatter | DevToolkit",
      description: "Formats JSON.",
    });
    expect(m.twitter).toMatchObject({ card: "summary", title: "JSON Formatter | DevToolkit" });
    expect(m.robots).toBeUndefined();
    expect(pageMetadata({ title: "x", description: "y", path: "/x", index: false }).robots).toEqual({ index: false, follow: true });
  });

  it("gives the home page a canonical URL so filtered views are not indexed separately", () => {
    expect(homeMetadata.alternates).toEqual({ canonical: "/" });
    expect(homeMetadata.title).toEqual({ absolute: "DevToolkit: developer tools that run in your browser" });
  });

  it("gives every tool page a unique title, description and canonical URL", async () => {
    const all = await Promise.all(TOOLS.map((t) => toolMetadata(t.slug)));
    const titles = all.map((m) => m.title);
    const descriptions = all.map((m) => m.description);
    const canonicals = all.map((m) => (m.alternates as { canonical: string }).canonical);

    expect(new Set(titles).size).toBe(TOOLS.length);
    expect(new Set(descriptions).size).toBe(TOOLS.length);
    expect(canonicals).toEqual(TOOLS.map((t) => `/tools/${t.slug}`));
    for (const m of all) expect(m.robots).toBeUndefined();
  });

  it("returns empty metadata for unknown slugs", async () => {
    expect(await toolMetadata("no-such-tool")).toEqual({});
  });
});
