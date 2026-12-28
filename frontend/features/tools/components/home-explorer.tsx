"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { addRecent } from "../preferences";
import {
  TOOLS,
  getActiveCategories,
  getFeaturedTools,
  resolveToolIds,
  toolHref,
  type ToolCategoryId,
} from "../registry";
import { searchTools } from "../search";
import { useFavoriteIds, useRecentIds } from "../use-preferences";
import { CategoryIcon } from "./category-icon";
import { ToolGrid } from "./tool-card";

const activeCategories = getActiveCategories();
const featuredTools = getFeaturedTools();

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-xl font-semibold tracking-tight">
      {children}
    </h2>
  );
}

/** Home page: hero search, categories, favorites, recent, featured and the full directory. */
export function HomeExplorer({ hero }: { hero: React.ReactNode }) {
  const router = useRouter();
  const searchId = React.useId();
  const allToolsHeading = React.useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<ToolCategoryId | null>(null);

  const favoriteIds = useFavoriteIds();
  const recentIds = useRecentIds();
  const favorites = resolveToolIds(favoriteIds);
  const recent = resolveToolIds(recentIds);

  const results = React.useMemo(() => searchTools(TOOLS, query, { category }), [query, category]);
  const filtering = query.trim() !== "" || category !== null;

  function clearFilters() {
    setQuery("");
    setCategory(null);
  }

  function showCategory(id: ToolCategoryId) {
    setCategory(id);
    // Move focus to the results so keyboard and screen reader users land on them.
    requestAnimationFrame(() => {
      allToolsHeading.current?.scrollIntoView?.({ block: "start" });
      allToolsHeading.current?.focus();
    });
  }

  function onSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && results.length > 0) {
      e.preventDefault();
      addRecent(results[0].id);
      router.push(toolHref(results[0]));
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      setQuery("");
    }
  }

  return (
    <div className="pb-16">
      <section className="border-b bg-linear-to-b from-secondary/60 to-background">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid max-w-3xl gap-4">{hero}</div>
          <div className="grid max-w-2xl gap-3">
            <label htmlFor={searchId} className="sr-only">
              Search tools
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id={searchId}
                type="search"
                value={query}
                maxLength={100}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onSearchKeyDown}
                aria-describedby={`${searchId}-hint`}
                placeholder="Search tools by name, task or category"
                className="h-14 w-full rounded-xl border border-input bg-card pr-4 pl-12 text-base shadow-raised outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
            <p id={`${searchId}-hint`} className="text-sm text-muted-foreground">
              Results update as you type. Press Enter to open the top result.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Popular:</span>
              {featuredTools.slice(0, 4).map((tool) => (
                <Link
                  key={tool.id}
                  href={toolHref(tool)}
                  onClick={() => addRecent(tool.id)}
                  className="rounded-full border bg-card px-3 py-1 font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {tool.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-14 px-4 pt-12 sm:px-6">
        {!filtering && (
          <>
            <section id="categories" aria-labelledby="categories-heading" className="grid scroll-mt-20 gap-4">
              <SectionHeading id="categories-heading">Categories</SectionHeading>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeCategories.map(({ category: c, count }) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => showCategory(c.id)}
                      className="flex h-full w-full items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-card transition-shadow outline-none hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                        <CategoryIcon id={c.id} className="size-5" />
                      </span>
                      <span className="grid gap-0.5">
                        <span className="font-semibold">
                          {c.name}{" "}
                          <span className="text-sm font-normal text-muted-foreground">
                            ({count} {count === 1 ? "tool" : "tools"})
                          </span>
                        </span>
                        <span className="text-sm text-muted-foreground">{c.description}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {favorites.length > 0 && (
              <section aria-labelledby="favorites-heading" className="grid gap-4">
                <SectionHeading id="favorites-heading">Your favorites</SectionHeading>
                <ToolGrid tools={favorites} favoriteIds={favoriteIds} />
              </section>
            )}

            {recent.length > 0 && (
              <section aria-labelledby="recent-heading" className="grid gap-3">
                <SectionHeading id="recent-heading">Recently used</SectionHeading>
                <ul className="flex flex-wrap gap-2">
                  {recent.map((tool) => (
                    <li key={tool.id}>
                      <Link
                        href={toolHref(tool)}
                        onClick={() => addRecent(tool.id)}
                        className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <CategoryIcon id={tool.category} className="size-4 text-muted-foreground" />
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="featured-heading" className="grid gap-4">
              <SectionHeading id="featured-heading">Featured tools</SectionHeading>
              <ToolGrid tools={featuredTools} favoriteIds={favoriteIds} />
            </section>
          </>
        )}

        <section id="all-tools" aria-labelledby="all-tools-heading" className="grid scroll-mt-20 gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="all-tools-heading"
              ref={allToolsHeading}
              tabIndex={-1}
              className="text-xl font-semibold tracking-tight outline-none"
            >
              All tools
            </h2>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {results.length} {results.length === 1 ? "tool" : "tools"}
            </p>
          </div>

          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={category === null ? "default" : "outline"}
              aria-pressed={category === null}
              onClick={() => setCategory(null)}
            >
              All
            </Button>
            {activeCategories.map(({ category: c }) => (
              <Button
                key={c.id}
                size="sm"
                variant={category === c.id ? "default" : "outline"}
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.name}
              </Button>
            ))}
          </div>

          {results.length > 0 ? (
            <ToolGrid tools={results} favoriteIds={favoriteIds} />
          ) : (
            <Alert title="No tools match your search">
              Try a different word, or{" "}
              <Button variant="link" className="h-auto p-0" onClick={clearFilters}>
                clear filters
              </Button>
              .
            </Alert>
          )}
        </section>
      </div>
    </div>
  );
}
