import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JsonLd } from "@/components/seo/json-ld";
import { TOOLS, toolHref } from "@/features/tools/registry";
import { breadcrumbJsonLd, serializeJsonLd, webApplicationJsonLd, websiteJsonLd } from "@/lib/json-ld";

afterEach(() => vi.unstubAllEnvs());

describe("serializeJsonLd", () => {
  it("escapes characters that could end the script tag or inject HTML", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script> & \u2028" });
    expect(out).not.toMatch(/[<>&\u2028]/);
    expect(out).toContain("\\u003c/script\\u003e");
    expect(JSON.parse(out)).toEqual({ name: "</script><script>alert(1)</script> & \u2028" });
  });
});

describe("JsonLd component", () => {
  it("renders one ld+json script that a hostile value cannot break out of", () => {
    const { container } = render(<JsonLd data={{ "@type": "Thing", name: "</script><img src=x onerror=alert(1)>" }} />);
    const scripts = container.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    expect(scripts[0].type).toBe("application/ld+json");
    expect(container.querySelector("img")).toBeNull();
    expect(JSON.parse(scripts[0].textContent!)).toMatchObject({ name: "</script><img src=x onerror=alert(1)>" });
  });
});

describe("structured data builders", () => {
  it("builds a breadcrumb list with absolute URLs and 1-based positions", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example");
    expect(
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "JSON Formatter", path: "/tools/json-formatter" },
      ]),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://devtoolkit.example/" },
        { "@type": "ListItem", position: 2, name: "JSON Formatter", item: "https://devtoolkit.example/tools/json-formatter" },
      ],
    });
  });

  it("claims a free offer only for free tools", () => {
    const free = webApplicationJsonLd({ name: "A", description: "d", path: "/tools/a", free: true });
    expect(free).toMatchObject({ "@type": "WebApplication", isAccessibleForFree: true, offers: { price: "0" } });
    const paid = webApplicationJsonLd({ name: "B", description: "d", path: "/tools/b", free: false });
    expect(paid.isAccessibleForFree).toBe(false);
    expect(paid).not.toHaveProperty("offers");
  });

  it("describes every registered tool with its own URL and description", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example");
    for (const tool of TOOLS) {
      const data = webApplicationJsonLd({ name: tool.name, description: tool.description, path: toolHref(tool), free: tool.access === "free" });
      expect(data.url).toBe(`https://devtoolkit.example/tools/${tool.slug}`);
      expect(data.description).toBe(tool.description);
      expect(data.offers).toBeDefined();
    }
  });

  it("describes the site on the home page", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://devtoolkit.example");
    expect(websiteJsonLd("Tools.")).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "DevToolkit",
      url: "https://devtoolkit.example/",
      description: "Tools.",
    });
  });
});
