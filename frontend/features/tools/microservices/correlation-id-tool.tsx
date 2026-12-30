"use client";

import * as React from "react";
import { CopyButton, DownloadButton } from "@/components/tool-shell/actions";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { plural } from "@/lib/format";
import { MAX_CORRELATION_COUNT, generateCorrelationIds, parseTraceparent, type CorrelationFormat } from "./correlation";
import { validateCount } from "../text/uuid";

const FORMATS = [
  { value: "traceparent", label: "W3C traceparent" },
  { value: "uuid-v4", label: "UUID v4" },
  { value: "uuid-v7", label: "UUID v7 (time-ordered)" },
  { value: "b3", label: "Zipkin b3" },
] as const;

const HAS_SAMPLED_FLAG: Record<CorrelationFormat, boolean> = { traceparent: true, b3: true, "uuid-v4": false, "uuid-v7": false };

export default function CorrelationIdTool() {
  const outputId = React.useId();
  const [format, setFormat] = React.useState<CorrelationFormat>("traceparent");
  const [countText, setCountText] = React.useState("5");
  const [sampled, setSampled] = React.useState(true);
  const [withHeader, setWithHeader] = React.useState(false);
  const [output, setOutput] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState("");
  const [check, setCheck] = React.useState("");

  function generate() {
    const parsed = validateCount(countText);
    if (!parsed.ok || parsed.count > MAX_CORRELATION_COUNT) {
      setError(`Enter a whole number from 1 to ${MAX_CORRELATION_COUNT}.`);
      return;
    }
    setError(null);
    setOutput(generateCorrelationIds({ format, count: parsed.count, sampled, withHeader }).join("\n"));
    setStatus(`Generated ${plural(parsed.count, "ID")} (${FORMATS.find((f) => f.value === format)?.label}).`);
  }

  const checked = check.trim() ? parseTraceparent(check) : null;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-3 shadow-card">
        <SelectOption label="Format" value={format} options={FORMATS} onChange={setFormat} />
        <Field label="How many" error={error} className="w-36">
          {(p) => (
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_CORRELATION_COUNT}
              value={countText}
              onChange={(e) => setCountText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") generate();
              }}
              {...p}
            />
          )}
        </Field>
        {HAS_SAMPLED_FLAG[format] && <CheckboxOption label="Sampled" checked={sampled} onChange={setSampled} />}
        <CheckboxOption label="Include header name" checked={withHeader} onChange={setWithHeader} />
        <Button onClick={generate}>Generate</Button>
      </div>

      <p className="text-sm text-muted-foreground">
        IDs are generated in your browser with a cryptographically secure random source. Spring Boot 3 with Micrometer
        Tracing reads and propagates traceparent by default; use b3 for Zipkin-only systems.
      </p>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={outputId}>Correlation IDs</Label>
          <div className="flex gap-2">
            <CopyButton value={output} />
            <DownloadButton value={output} filename="correlation-ids.txt" mimeType="text/plain" />
          </div>
        </div>
        <Textarea
          id={outputId}
          value={output}
          readOnly
          placeholder="Choose a format and select Generate."
          spellCheck={false}
          className="min-h-48 bg-muted/40 font-mono text-sm sm:text-sm"
        />
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
          {status}
        </p>
      </div>

      <Field
        label="Check a traceparent"
        description={
          checked === null
            ? "Paste a traceparent value to validate it."
            : checked.ok
              ? `Valid. Trace ID ${checked.traceId}, parent ID ${checked.parentId}, ${checked.sampled ? "sampled" : "not sampled"}.`
              : undefined
        }
        error={checked && !checked.ok ? checked.error : undefined}
      >
        {(p) => (
          <Input
            value={check}
            onChange={(e) => setCheck(e.target.value)}
            placeholder="00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
            spellCheck={false}
            autoComplete="off"
            className="font-mono"
            {...p}
          />
        )}
      </Field>
    </div>
  );
}
