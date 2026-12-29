"use client";

import * as React from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import { CopyButton, DownloadButton } from "@/components/tool-shell/actions";
import { ConfirmResetDialog, RESET_CONFIRM_THRESHOLD } from "@/components/tool-shell/confirm-reset-dialog";
import { CheckboxOption, toolControlClasses } from "@/components/tool-shell/tool-options";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/format";
import { MAX_DIFF_INPUT, computeDiff, type DiffComputation, type DiffRow } from "./diff";

const ROW_LIMIT = 5000;

export const DIFF_EXAMPLES = [
  {
    id: "spring-config",
    label: "Spring Boot application.yml",
    original: [
      "server:",
      "  port: 8080",
      "spring:",
      "  datasource:",
      "    url: jdbc:postgresql://localhost:5432/app",
      "    username: app",
      "  jpa:",
      "    show-sql: true",
    ].join("\n"),
    changed: [
      "server:",
      "  port: 8081",
      "spring:",
      "  datasource:",
      "    url: jdbc:postgresql://db:5432/app",
      "    username: app",
      "    hikari:",
      "      maximum-pool-size: 10",
      "  jpa:",
      "    show-sql: false",
    ].join("\n"),
  },
  {
    id: "java-method",
    label: "Java method change",
    original: [
      "public Order findOrder(String id) {",
      "    return repository.findById(id).get();",
      "}",
    ].join("\n"),
    changed: [
      "public Order findOrder(String id) {",
      "    return repository.findById(id)",
      '        .orElseThrow(() -> new OrderNotFoundException(id));',
      "}",
    ].join("\n"),
  },
] as const;

function Side({ no, text, kind }: { no: number | null; text: string | null; kind: "removed" | "added" | "equal" }) {
  const marker = kind === "removed" ? "−" : kind === "added" ? "+" : "";
  return (
    <>
      <td className="w-12 px-2 py-0.5 text-right align-top font-mono text-xs text-muted-foreground select-none">
        {no ?? ""}
      </td>
      <td
        className={cn(
          "px-2 py-0.5 align-top font-mono text-sm break-all whitespace-pre-wrap",
          text !== null && kind === "removed" && "bg-destructive/10",
          text !== null && kind === "added" && "bg-success/10",
          text === null && "bg-muted/40",
        )}
      >
        {text !== null && (
          <>
            {marker && (
              <span aria-hidden="true" className={cn("mr-2 select-none", kind === "removed" ? "text-destructive" : "text-success")}>
                {marker}
              </span>
            )}
            {kind !== "equal" && <span className="sr-only">{kind === "removed" ? "Removed: " : "Added: "}</span>}
            {text || "\u00a0"}
          </>
        )}
      </td>
    </>
  );
}

function DiffTable({ rows }: { rows: DiffRow[] }) {
  const visible = rows.slice(0, ROW_LIMIT);
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[40rem] table-fixed border-collapse">
        <caption className="sr-only">Line-by-line comparison</caption>
        <colgroup>
          <col className="w-12" />
          <col />
          <col className="w-12" />
          <col />
        </colgroup>
        <thead className="bg-muted text-left text-sm text-muted-foreground">
          <tr>
            <th scope="colgroup" colSpan={2} className="px-2 py-2 font-medium">
              Original
            </th>
            <th scope="colgroup" colSpan={2} className="border-l px-2 py-2 font-medium">
              Changed
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row, i) => (
            <tr key={i} className="border-t">
              <Side no={row.oldNo} text={row.oldText} kind={row.kind === "equal" ? "equal" : "removed"} />
              <Side no={row.newNo} text={row.newText} kind={row.kind === "equal" ? "equal" : "added"} />
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > ROW_LIMIT && (
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">
          Showing the first {ROW_LIMIT.toLocaleString("en-US")} of {rows.length.toLocaleString("en-US")} lines. Download the
          patch for the full comparison.
        </p>
      )}
    </div>
  );
}

export default function TextDiffTool() {
  const exampleId = React.useId();
  const originalRef = React.useRef<HTMLTextAreaElement>(null);
  const focusAfterReset = React.useRef(false);
  const [original, setOriginal] = React.useState("");
  const [changed, setChanged] = React.useState("");
  const [ignoreWhitespace, setIgnoreWhitespace] = React.useState(false);
  const [result, setResult] = React.useState<DiffComputation | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  function compare(a = original, b = changed, iw = ignoreWhitespace) {
    setResult(a || b ? computeDiff(a, b, { ignoreWhitespace: iw }) : null);
  }

  function clear() {
    setOriginal("");
    setChanged("");
    setResult(null);
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      compare();
    }
  };

  const hasDifferences = result?.ok && result.added + result.removed > 0;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
        <Button onClick={() => compare()} disabled={!original && !changed} aria-keyshortcuts="Control+Enter">
          Compare
        </Button>
        <label htmlFor={exampleId} className="sr-only">
          Load example
        </label>
        <select
          id={exampleId}
          value=""
          onChange={(e) => {
            const example = DIFF_EXAMPLES.find((x) => x.id === e.target.value);
            if (example) {
              setOriginal(example.original);
              setChanged(example.changed);
              compare(example.original, example.changed);
            }
          }}
          className={toolControlClasses}
        >
          <option value="">Load example…</option>
          {DIFF_EXAMPLES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
        <CheckboxOption
          label="Ignore leading/trailing whitespace"
          checked={ignoreWhitespace}
          onChange={(value) => {
            setIgnoreWhitespace(value);
            if (result) compare(original, changed, value);
          }}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={!original && !changed}
          onClick={() => {
            setOriginal(changed);
            setChanged(original);
            if (result) compare(changed, original);
          }}
        >
          <ArrowLeftRight aria-hidden="true" /> Swap
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={!original && !changed}
          onClick={() => {
            if (original.length + changed.length > RESET_CONFIRM_THRESHOLD) {
              setConfirmOpen(true);
            } else {
              clear();
              originalRef.current?.focus();
            }
          }}
        >
          <RotateCcw aria-hidden="true" /> Reset
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Original text" description="Press Ctrl+Enter to compare.">
          {(p) => (
            <Textarea
              ref={originalRef}
              value={original}
              onChange={(e) => setOriginal(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={MAX_DIFF_INPUT}
              spellCheck={false}
              className="min-h-56 font-mono text-sm sm:text-sm"
              {...p}
            />
          )}
        </Field>
        <Field label="Changed text" description="Press Ctrl+Enter to compare.">
          {(p) => (
            <Textarea
              value={changed}
              onChange={(e) => setChanged(e.target.value)}
              onKeyDown={onKeyDown}
              maxLength={MAX_DIFF_INPUT}
              spellCheck={false}
              className="min-h-56 font-mono text-sm sm:text-sm"
              {...p}
            />
          )}
        </Field>
      </div>

      <section aria-labelledby="diff-results-heading" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="diff-results-heading" className="text-lg font-semibold tracking-tight">
            Differences
          </h2>
          <div className="flex gap-2">
            <CopyButton value={hasDifferences && result?.ok ? result.patch : ""} />
            <DownloadButton
              value={hasDifferences && result?.ok ? result.patch : ""}
              filename="changes.patch"
              mimeType="text/x-diff"
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {result?.ok && hasDifferences
            ? `${plural(result.added, "line")} added, ${result.removed.toLocaleString("en-US")} removed, ${result.unchanged.toLocaleString("en-US")} unchanged.`
            : ""}
        </p>
        {!result && <p className="text-sm text-muted-foreground">Paste two versions of a text and select Compare.</p>}
        {result && !result.ok && (
          <Alert variant="error" title="Could not compare">
            {result.error}
          </Alert>
        )}
        {result?.ok && !hasDifferences && (
          <Alert variant="success" title="No differences">
            Both texts are identical{ignoreWhitespace ? ", ignoring leading and trailing whitespace" : ""}.
          </Alert>
        )}
        {result?.ok && hasDifferences && <DiffTable rows={result.rows} />}
      </section>

      <ConfirmResetDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={() => {
          clear();
          focusAfterReset.current = true;
        }}
        onCloseAutoFocus={(e) => {
          if (focusAfterReset.current) {
            e.preventDefault();
            focusAfterReset.current = false;
            originalRef.current?.focus();
          }
        }}
      />
    </div>
  );
}
