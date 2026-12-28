"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { addRecent } from "../preferences";
import { TOOLS, toolHref, type ToolMeta } from "../registry";
import { searchTools } from "../search";
import { CategoryIcon } from "./category-icon";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Global tool search. Opens with "/" (outside text fields) or Ctrl/Cmd+K. */
export function SearchCommand() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          aria-keyshortcuts="/ Control+K"
          className="h-9 justify-start gap-2 px-3 text-muted-foreground sm:w-64"
        >
          <Search aria-hidden="true" />
          <span>Search tools…</span>
          <kbd className="ml-auto hidden rounded border bg-muted px-1.5 font-mono text-xs sm:inline">
            /
          </kbd>
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search tools</DialogTitle>
        <DialogDescription className="sr-only">
          Type to filter. Use the arrow keys to choose a tool and Enter to open it.
        </DialogDescription>
        <SearchPanel onNavigate={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SearchPanel({ onNavigate }: { onNavigate: () => void }) {
  const router = useRouter();
  const listId = React.useId();
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);

  const results = React.useMemo(() => searchTools(TOOLS, query), [query]);
  const activeIndex = Math.min(active, results.length - 1);
  const optionId = (i: number) => `${listId}-option-${i}`;

  React.useEffect(() => {
    if (activeIndex >= 0) {
      document
        .getElementById(`${listId}-option-${activeIndex}`)
        ?.scrollIntoView?.({ block: "nearest" });
    }
  }, [activeIndex, listId]);

  function open(tool: ToolMeta) {
    addRecent(tool.id);
    onNavigate();
    router.push(toolHref(tool));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      open(results[activeIndex]);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          role="combobox"
          aria-label="Search tools"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={results.length ? optionId(activeIndex) : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          maxLength={100}
          placeholder="Search by name, task or category"
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {results.length} {results.length === 1 ? "tool" : "tools"} found
      </p>
      {results.length > 0 ? (
        <ul id={listId} role="listbox" aria-label="Tools" className="max-h-80 overflow-y-auto p-2">
          {results.map((tool, i) => (
            <li
              key={tool.id}
              id={optionId(i)}
              role="option"
              aria-selected={i === activeIndex}
              onMouseMove={() => setActive(i)}
              onClick={() => open(tool)}
              className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 aria-selected:bg-accent aria-selected:text-accent-foreground"
            >
              <CategoryIcon id={tool.category} className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <div className="text-sm font-medium">{tool.name}</div>
                <div className="truncate text-xs text-muted-foreground">{tool.description}</div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-6 text-center text-sm text-muted-foreground">
          No tools match &ldquo;{query}&rdquo;.
        </p>
      )}
    </div>
  );
}
