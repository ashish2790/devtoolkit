"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addRecent, toggleFavorite } from "../preferences";
import { getCategory, toolHref, type ToolMeta } from "../registry";
import { CategoryIcon } from "./category-icon";

export function FavoriteButton({
  tool,
  isFavorite,
  className,
}: {
  tool: ToolMeta;
  isFavorite: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Favorite ${tool.name}`}
      aria-pressed={isFavorite}
      onClick={() => toggleFavorite(tool.id)}
      className={cn("size-9 text-muted-foreground", isFavorite && "text-primary", className)}
    >
      <Star className={cn(isFavorite && "fill-current")} aria-hidden="true" />
    </Button>
  );
}

export function ToolCard({ tool, isFavorite }: { tool: ToolMeta; isFavorite: boolean }) {
  const category = getCategory(tool.category);
  return (
    <li className="relative flex flex-col gap-3 rounded-xl border bg-card p-5 text-card-foreground shadow-card transition-shadow focus-within:shadow-raised hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <CategoryIcon id={tool.category} className="size-5" />
        </span>
        {/* Sits above the stretched link so it stays independently clickable. */}
        <FavoriteButton tool={tool} isFavorite={isFavorite} className="relative z-10 -mt-1 -mr-2" />
      </div>
      <div className="grid gap-1">
        <h3 className="font-semibold leading-tight">
          <Link
            href={toolHref(tool)}
            onClick={() => addRecent(tool.id)}
            className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-background"
          >
            {tool.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{tool.description}</p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{category.name}</span>
        {tool.execution === "browser" && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">Runs in browser</span>
        )}
      </div>
    </li>
  );
}

export function ToolGrid({ tools, favoriteIds }: { tools: ToolMeta[]; favoriteIds: string[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {tools.map((tool) => (
        <ToolCard key={tool.id} tool={tool} isFavorite={favoriteIds.includes(tool.id)} />
      ))}
    </ul>
  );
}
