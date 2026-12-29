"use client";

import * as React from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, DownloadButton } from "./actions";
import { toolControlClasses } from "./tool-options";
import type { ToolExample, ToolResult } from "./types";

/** Default input cap. Tools can lower or raise it. */
export const DEFAULT_MAX_INPUT_LENGTH = 1_000_000;
/** Ask before clearing more than this many characters. */
export const RESET_CONFIRM_THRESHOLD = 500;

/** A value, or a function of the current options (e.g. labels that follow a direction toggle). */
type ByOptions<O, T> = T | ((options: O) => T);

function resolveByOptions<O, T>(value: ByOptions<O, T>, options: O): T {
  return typeof value === "function" ? (value as (o: O) => T)(options) : value;
}

/**
 * Renders tool-specific options. A component (rather than calling renderOptions inline)
 * keeps onChange an event-handler prop, so the shell's refs are only touched in handlers.
 */
function ToolOptionsSlot<O>({
  render,
  options,
  onChange,
}: {
  render: (options: O, setOptions: (next: O) => void) => React.ReactNode;
  options: O;
  onChange: (next: O) => void;
}) {
  return <>{render(options, onChange)}</>;
}

export type TextTransformToolProps<O> = {
  inputLabel: ByOptions<O, string>;
  outputLabel: ByOptions<O, string>;
  /** Primary action, e.g. "Format". */
  actionLabel: string;
  inputPlaceholder?: ByOptions<O, string>;
  examples?: readonly ToolExample[];
  defaultOptions: O;
  renderOptions?: (options: O, setOptions: (next: O) => void) => React.ReactNode;
  /** Runs locally. Return a Promise only for genuinely asynchronous work. */
  transform: (input: string, options: O) => ToolResult | Promise<ToolResult>;
  download?: ByOptions<O, { filename: string; mimeType: string } | undefined>;
  /** Two-way converters: moves output into input and flips the options. */
  swap?: (options: O) => O;
  maxInputLength?: number;
};

/**
 * Shared workspace for tools that turn one text input into one text output.
 * Input stays in component state only: it is never persisted or sent anywhere.
 */
export function TextTransformTool<O>({
  inputLabel,
  outputLabel,
  actionLabel,
  inputPlaceholder,
  examples = [],
  defaultOptions,
  renderOptions,
  transform,
  download: downloadProp,
  swap,
  maxInputLength = DEFAULT_MAX_INPUT_LENGTH,
}: TextTransformToolProps<O>) {
  const outputId = React.useId();
  const exampleId = React.useId();
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const runId = React.useRef(0);
  const focusInputAfterDialog = React.useRef(false);

  const [input, setInput] = React.useState("");
  const [options, setOptions] = React.useState<O>(defaultOptions);
  const [output, setOutput] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState("");
  const [running, setRunning] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const download = resolveByOptions(downloadProp, options);

  async function run(value: string = input, opts: O = options) {
    const id = ++runId.current;

    if (!value.trim()) {
      setRunning(false);
      setOutput("");
      setError(null);
      setStatus("");
      return;
    }
    if (value.length > maxInputLength) {
      setRunning(false);
      setOutput("");
      setStatus("");
      setError(
        `Input is too large (${value.length.toLocaleString("en-US")} characters). The limit is ${maxInputLength.toLocaleString("en-US")}.`,
      );
      return;
    }

    let result: ToolResult;
    try {
      const pending = transform(value, opts);
      if (pending instanceof Promise) {
        setRunning(true);
        result = await pending;
      } else {
        result = pending;
      }
    } catch {
      result = { ok: false, error: "Something went wrong while processing the input." };
    }

    if (id !== runId.current) return; // a newer run or a reset superseded this one
    setRunning(false);
    if (result.ok) {
      setOutput(result.output);
      setError(null);
      setStatus(result.message ?? "Done.");
    } else {
      setOutput("");
      setError(result.error);
      setStatus("");
    }
  }

  function updateOptions(next: O) {
    setOptions(next);
    if (output || error) void run(input, next);
  }

  function swapDirection() {
    if (!swap || !output) return;
    const next = swap(options);
    setInput(output);
    setOptions(next);
    void run(output, next);
  }

  function clear() {
    runId.current++;
    setInput("");
    setOutput("");
    setError(null);
    setStatus("");
    setRunning(false);
  }

  function requestReset() {
    if (input.length > RESET_CONFIRM_THRESHOLD) {
      setConfirmOpen(true);
    } else {
      clear();
      inputRef.current?.focus();
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
        <Button
          onClick={() => void run()}
          disabled={!input.trim()}
          loading={running}
          aria-keyshortcuts="Control+Enter"
        >
          {actionLabel}
        </Button>
        {examples.length > 0 && (
          <>
            <label htmlFor={exampleId} className="sr-only">
              Load example
            </label>
            <select
              id={exampleId}
              value=""
              onChange={(e) => {
                const example = examples.find((x) => x.id === e.target.value);
                if (example) {
                  setInput(example.input);
                  void run(example.input);
                }
              }}
              className={toolControlClasses}
            >
              <option value="">Load example…</option>
              {examples.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </>
        )}
        {renderOptions && (
          <ToolOptionsSlot render={renderOptions} options={options} onChange={updateOptions} />
        )}
        {swap && (
          <Button variant="outline" size="sm" onClick={swapDirection} disabled={!output}>
            <ArrowLeftRight aria-hidden="true" /> Swap
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={requestReset}
          disabled={!input && !output && !error}
        >
          <RotateCcw aria-hidden="true" /> Reset
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Field
          label={resolveByOptions(inputLabel, options)}
          description="Press Ctrl+Enter to run."
          error={error}
          className="content-start"
        >
          {(p) => (
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void run();
                }
              }}
              placeholder={inputPlaceholder && resolveByOptions(inputPlaceholder, options)}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              className="min-h-72 font-mono text-sm sm:text-sm"
              {...p}
            />
          )}
        </Field>

        <div className="grid content-start gap-2">
          <div className="flex min-h-5 flex-wrap items-center justify-between gap-2">
            <Label htmlFor={outputId}>{resolveByOptions(outputLabel, options)}</Label>
            <div className="flex gap-2">
              <CopyButton value={output} />
              {download && (
                <DownloadButton value={output} filename={download.filename} mimeType={download.mimeType} />
              )}
            </div>
          </div>
          <Textarea
            id={outputId}
            value={output}
            readOnly
            placeholder="Output appears here."
            spellCheck={false}
            className="min-h-72 bg-muted/40 font-mono text-sm sm:text-sm"
          />
          <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {status}
          </p>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            if (focusInputAfterDialog.current) {
              e.preventDefault();
              focusInputAfterDialog.current = false;
              inputRef.current?.focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Clear input and output?</DialogTitle>
            <DialogDescription>
              The content you pasted will be removed from this page. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                clear();
                focusInputAfterDialog.current = true;
                setConfirmOpen(false);
              }}
            >
              Clear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
