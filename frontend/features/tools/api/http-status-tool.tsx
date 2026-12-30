"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/format";
import { STATUS_CLASSES, searchStatuses, springSnippet, statusClass, type StatusClass } from "./http-status";

const CLASS_STYLES: Record<StatusClass, string> = {
  "1xx": "bg-muted text-muted-foreground",
  "2xx": "bg-success/15 text-foreground",
  "3xx": "bg-secondary text-secondary-foreground",
  "4xx": "bg-destructive/15 text-foreground",
  "5xx": "bg-destructive/25 text-foreground",
};

export default function HttpStatusTool() {
  const searchId = React.useId();
  const [query, setQuery] = React.useState("");
  const [cls, setCls] = React.useState<StatusClass | null>(null);
  const results = React.useMemo(() => searchStatuses(query, cls), [query, cls]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 rounded-xl border bg-card p-3 shadow-card">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Search status codes
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={100}
            placeholder="Search by code (404), name (conflict) or problem (rate limit)"
            className="h-10 w-full rounded-md border border-input bg-card pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-sm"
          />
        </div>
        <div role="group" aria-label="Filter by class" className="flex flex-wrap gap-2">
          <Button size="sm" variant={cls === null ? "default" : "outline"} aria-pressed={cls === null} onClick={() => setCls(null)}>
            All
          </Button>
          {STATUS_CLASSES.map((c) => (
            <Button
              key={c.id}
              size="sm"
              variant={cls === c.id ? "default" : "outline"}
              aria-pressed={cls === c.id}
              onClick={() => setCls(c.id)}
            >
              {c.label}
            </Button>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {plural(results.length, "status code")}
      </p>

      {results.length === 0 ? (
        <Alert title="No status codes match">Try a code like 404, or a word like timeout or redirect.</Alert>
      ) : (
        <ul className="grid gap-3">
          {results.map((s) => (
            <li key={s.code} id={`status-${s.code}`} className="scroll-mt-24 rounded-xl border bg-card p-4 shadow-card">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={cn("rounded-md px-2 py-0.5 font-mono text-sm font-semibold", CLASS_STYLES[statusClass(s.code)])}>
                  {s.code}
                </span>
                <h3 className="font-semibold">{s.phrase}</h3>
                {s.retryable && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Safe to retry</span>
                )}
              </div>
              <p className="mt-2 text-sm">{s.meaning}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.guidance}</p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                Spring: ResponseEntity.status({springSnippet(s)})
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
