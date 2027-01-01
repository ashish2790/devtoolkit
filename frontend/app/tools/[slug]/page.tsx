import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/tool-shell/breadcrumbs";
import { PrivacyNote } from "@/components/tool-shell/privacy-note";
import { ToolFaqs, ToolGuide } from "@/features/tools/components/tool-guide";
import { ToolWorkspace } from "@/features/tools/components/tool-workspace";
import { getToolContent } from "@/features/tools/seo";
import { isImplemented } from "@/features/tools/implemented";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, webApplicationJsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/seo";
import {
  TOOLS,
  getCategory,
  getRelatedTools,
  getToolBySlug,
  toolHref,
} from "@/features/tools/registry";

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return {};
  return pageMetadata({
    // The search title targets the query; the visible H1 stays the short tool name.
    title: getToolContent(tool.id)?.seoTitle ?? tool.name,
    description: tool.description,
    path: toolHref(tool),
    index: isImplemented(tool.id),
  });
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const category = getCategory(tool.category);
  const related = getRelatedTools(tool);
  const content = getToolContent(tool.id);
  // One list feeds both the visible breadcrumbs and the structured data, so they always match.
  const crumbs = [
    { name: "Home", path: "/" },
    { name: tool.name, path: toolHref(tool) },
  ];

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd
        data={webApplicationJsonLd({
          name: tool.name,
          description: tool.description,
          path: toolHref(tool),
          free: tool.access === "free",
        })}
      />
      <div className="grid gap-3">
        <Breadcrumbs items={crumbs.map((c) => ({ label: c.name, href: c.path }))} />
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{tool.name}</h1>
        <p className="max-w-3xl text-lg text-muted-foreground">{tool.description}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <PrivacyNote execution={tool.execution} />
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {category.name}
          </span>
        </div>
      </div>

      <ToolWorkspace toolId={tool.id} />

      {content && <ToolGuide name={tool.name} execution={tool.execution} content={content} />}

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="grid gap-4">
          <h2 id="related-heading" className="text-xl font-semibold tracking-tight">
            Related tools
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((t) => (
              <li key={t.id}>
                <Link
                  href={toolHref(t)}
                  className="grid h-full gap-1 rounded-xl border bg-card p-4 shadow-card transition-shadow outline-none hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span className="font-semibold">{t.name}</span>
                  <span className="text-sm text-muted-foreground">{t.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {content && <ToolFaqs faqs={content.faqs} />}
    </div>
  );
}
