"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { ConfirmResetDialog, RESET_CONFIRM_THRESHOLD } from "@/components/tool-shell/confirm-reset-dialog";
import { toolControlClasses } from "@/components/tool-shell/tool-options";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { plural } from "@/lib/format";
import {
  MAX_MATCHES,
  MAX_PATTERN_LENGTH,
  MAX_TEXT_LENGTH,
  validateFlags,
  type RegexMatch,
  type RegexRequest,
  type RegexResult,
} from "./regex";
import { createRegexRunner, type RegexRunner } from "./regex-runner";

const DEBOUNCE_MS = 250;
const PREVIEW_LIMIT = 50_000;
const TABLE_LIMIT = 200;

export const REGEX_EXAMPLES = [
  {
    id: "emails",
    label: "Email addresses",
    pattern: String.raw`[\w.+-]+@[\w-]+\.[\w.]+`,
    flags: "g",
    text: "Contact ada@example.com or grace.hopper@navy.mil for access.",
  },
  {
    id: "dates",
    label: "ISO dates with named groups",
    pattern: String.raw`(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})`,
    flags: "g",
    text: "Released 2026-01-15, patched 2026-02-03.",
  },
  {
    id: "log-levels",
    label: "Spring Boot log errors and warnings",
    pattern: String.raw`^\S+ \S+\s+(ERROR|WARN)\b.*$`,
    flags: "gm",
    text: [
      "2026-01-15 09:30:00.123  INFO 4242 --- [main] c.d.App : Started App in 2.1 seconds",
      "2026-01-15 09:30:05.456  WARN 4242 --- [nio-8080-exec-1] c.d.Orders : Slow query: 1200 ms",
      "2026-01-15 09:30:07.789 ERROR 4242 --- [nio-8080-exec-2] c.d.Orders : Order A-1001 not found",
    ].join("\n"),
  },
  {
    id: "catastrophic",
    label: "Catastrophic backtracking (stopped safely)",
    pattern: "^(a+)+$",
    flags: "",
    text: `${"a".repeat(32)}!`,
  },
] as const;

type State =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; result: RegexResult; request: RegexRequest };

function Highlighted({ text, matches }: { text: string; matches: RegexMatch[] }) {
  const truncated = text.length > PREVIEW_LIMIT;
  const visible = truncated ? text.slice(0, PREVIEW_LIMIT) : text;
  const parts: React.ReactNode[] = [];
  let pos = 0;
  for (const m of matches) {
    if (m.end === m.index || m.index < pos || m.end > visible.length) continue;
    parts.push(visible.slice(pos, m.index));
    parts.push(
      <mark key={m.index} className="rounded-sm bg-primary/25 text-foreground">
        {visible.slice(m.index, m.end)}
      </mark>,
    );
    pos = m.end;
  }
  parts.push(visible.slice(pos));

  return (
    <div className="grid gap-1">
      <pre className="max-h-80 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-sm break-words whitespace-pre-wrap">
        {parts}
      </pre>
      {truncated && (
        <p className="text-xs text-muted-foreground">
          The preview shows the first {PREVIEW_LIMIT.toLocaleString("en-US")} characters.
        </p>
      )}
    </div>
  );
}

const show = (value: string | undefined) => (value === undefined ? "(no match)" : value === "" ? "(empty)" : value);

function MatchTable({ matches }: { matches: RegexMatch[] }) {
  const rows = matches.slice(0, TABLE_LIMIT);
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Matches and capture groups</caption>
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">#</th>
            <th scope="col" className="px-3 py-2 font-medium">Position</th>
            <th scope="col" className="px-3 py-2 font-medium">Match</th>
            <th scope="col" className="px-3 py-2 font-medium">Groups</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m, i) => {
            const named = Object.entries(m.named);
            return (
              <tr key={`${m.index}-${i}`} className="border-t align-top">
                <td className="px-3 py-2 text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2 font-mono whitespace-nowrap">
                  {m.index}–{m.end}
                </td>
                <td className="px-3 py-2 font-mono break-all whitespace-pre-wrap">{show(m.value)}</td>
                <td className="px-3 py-2 font-mono break-all whitespace-pre-wrap">
                  {m.groups.length === 0
                    ? "—"
                    : named.length > 0
                      ? named.map(([name, v]) => `${name}: ${show(v)}`).join("\n")
                      : m.groups.map((g, gi) => `$${gi + 1}: ${show(g)}`).join("\n")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {matches.length > TABLE_LIMIT && (
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">
          Showing the first {TABLE_LIMIT} of {matches.length.toLocaleString("en-US")} matches.
        </p>
      )}
    </div>
  );
}

/** Regex tester. Patterns run in a Web Worker with a time limit (see regex-runner.ts). */
export function RegexTester({ createRunner = createRegexRunner }: { createRunner?: () => RegexRunner }) {
  const exampleId = React.useId();
  const runnerRef = React.useRef<RegexRunner | null>(null);
  const requestId = React.useRef(0);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const focusAfterReset = React.useRef(false);

  const [pattern, setPattern] = React.useState("");
  const [flags, setFlags] = React.useState("g");
  const [text, setText] = React.useState("");
  const [state, setState] = React.useState<State>({ status: "idle" });
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  React.useEffect(() => () => runnerRef.current?.dispose(), []);

  React.useEffect(() => {
    const id = ++requestId.current;
    const timer = setTimeout(() => {
      if (!pattern) {
        setState({ status: "idle" });
        return;
      }
      const request = { pattern, flags, text };
      setState({ status: "running" });
      runnerRef.current ??= createRunner();
      void runnerRef.current.run(request).then((result) => {
        if (id === requestId.current) setState({ status: "done", result, request });
      });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [pattern, flags, text, createRunner]);

  const flagsError = validateFlags(flags);
  const result = state.status === "done" ? state.result : null;
  const patternError = result && !result.ok && !flagsError ? result.error : null;

  function clear() {
    setPattern("");
    setText("");
    setFlags("g");
  }

  let summary = "";
  if (state.status === "running") summary = "Testing…";
  else if (result?.ok) {
    summary =
      result.matches.length === 0
        ? "No matches."
        : `${plural(result.matches.length, "match", "matches")}.${result.truncated ? ` Stopped after the first ${MAX_MATCHES.toLocaleString("en-US")}.` : ""}`;
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
        <label htmlFor={exampleId} className="sr-only">
          Load example
        </label>
        <select
          id={exampleId}
          value=""
          onChange={(e) => {
            const example = REGEX_EXAMPLES.find((x) => x.id === e.target.value);
            if (example) {
              setPattern(example.pattern);
              setFlags(example.flags);
              setText(example.text);
            }
          }}
          className={toolControlClasses}
        >
          <option value="">Load example…</option>
          {REGEX_EXAMPLES.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">Results update as you type.</p>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={!pattern && !text}
          onClick={() => {
            if (text.length > RESET_CONFIRM_THRESHOLD) setConfirmOpen(true);
            else clear();
          }}
        >
          <RotateCcw aria-hidden="true" /> Reset
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field
          label="Pattern"
          description="JavaScript regular expression, without the surrounding slashes."
          error={patternError}
        >
          {(p) => (
            <Input
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              maxLength={MAX_PATTERN_LENGTH}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              placeholder={String.raw`\d{3}-\d{4}`}
              className="font-mono"
              {...p}
            />
          )}
        </Field>
        <Field label="Flags" description="g i m s u v y d" error={flagsError}>
          {(p) => (
            <Input
              value={flags}
              onChange={(e) => setFlags(e.target.value)}
              maxLength={8}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              className="font-mono"
              {...p}
            />
          )}
        </Field>
      </div>

      <Field label="Test text">
        {(p) => (
          <Textarea
            ref={textRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            spellCheck={false}
            placeholder="Paste the text to search."
            className="min-h-48 font-mono text-sm sm:text-sm"
            {...p}
          />
        )}
      </Field>

      <section aria-labelledby="regex-results-heading" className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="regex-results-heading" className="text-lg font-semibold tracking-tight">
            Matches
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {summary}
          </p>
        </div>
        {state.status === "idle" && (
          <p className="text-sm text-muted-foreground">Enter a pattern and some text to see matches.</p>
        )}
        {result && !result.ok && result.error && !patternError && !flagsError && (
          <Alert variant="error" title="The pattern could not run">
            {result.error}
          </Alert>
        )}
        {state.status === "done" && state.result.ok && state.result.matches.length > 0 && (
          <>
            <Highlighted text={state.request.text} matches={state.result.matches} />
            <MatchTable matches={state.result.matches} />
          </>
        )}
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
            textRef.current?.focus();
          }
        }}
      />
    </div>
  );
}

export default function RegexTesterTool() {
  return <RegexTester />;
}
