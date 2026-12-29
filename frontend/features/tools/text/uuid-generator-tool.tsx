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
import { MAX_UUID_COUNT, generateUuids, validateCount, type UuidVersion } from "./uuid";

const VERSIONS = [
  { value: "v4", label: "v4 (random)" },
  { value: "v7", label: "v7 (time-ordered)" },
] as const;

export default function UuidGeneratorTool() {
  const outputId = React.useId();
  const [countText, setCountText] = React.useState("5");
  const [version, setVersion] = React.useState<UuidVersion>("v4");
  const [uppercase, setUppercase] = React.useState(false);
  const [hyphens, setHyphens] = React.useState(true);
  const [output, setOutput] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState("");

  function generate() {
    const parsed = validateCount(countText);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setOutput(generateUuids({ count: parsed.count, version, uppercase, hyphens }).join("\n"));
    setStatus(
      `Generated ${plural(parsed.count, "UUID")} (${version === "v7" ? "version 7, time-ordered" : "version 4, random"}).`,
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-3 shadow-card">
        <Field label="How many" error={error} className="w-36">
          {(p) => (
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_UUID_COUNT}
              value={countText}
              onChange={(e) => setCountText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") generate();
              }}
              {...p}
            />
          )}
        </Field>
        <SelectOption label="Version" value={version} options={VERSIONS} onChange={setVersion} />
        <CheckboxOption label="Uppercase" checked={uppercase} onChange={setUppercase} />
        <CheckboxOption label="Hyphens" checked={hyphens} onChange={setHyphens} />
        <Button onClick={generate}>Generate</Button>
      </div>

      <p className="text-sm text-muted-foreground">
        UUIDs are generated in your browser with a cryptographically secure random source. Version 7
        UUIDs start with a timestamp, so they sort by creation time and index well as database keys.
      </p>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={outputId}>UUIDs</Label>
          <div className="flex gap-2">
            <CopyButton value={output} />
            <DownloadButton value={output} filename="uuids.txt" mimeType="text/plain" />
          </div>
        </div>
        <Textarea
          id={outputId}
          value={output}
          readOnly
          placeholder="Choose how many and select Generate."
          spellCheck={false}
          className="min-h-64 bg-muted/40 font-mono text-sm sm:text-sm"
        />
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
          {status}
        </p>
      </div>
    </div>
  );
}
