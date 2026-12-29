"use client";

import { Clock } from "lucide-react";
import { TextTransformTool, type ToolbarExtraProps } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { Button } from "@/components/ui/button";
import { convertTimestamp, type TimestampOptions } from "./timestamp";

export const TIMESTAMP_EXAMPLES: readonly ToolExample<TimestampOptions>[] = [
  { id: "seconds", label: "Unix seconds", input: "1768469400", options: { mode: "to-date", unit: "auto" } },
  { id: "millis", label: "Java / JavaScript milliseconds", input: "1768469400000", options: { mode: "to-date", unit: "auto" } },
  { id: "iso", label: "ISO 8601 date (UTC)", input: "2026-01-15T09:30:00Z", options: { mode: "to-timestamp" } },
  { id: "offset", label: "Date with an offset (+05:30)", input: "2026-01-15 15:00:00+05:30", options: { mode: "to-timestamp" } },
];

const MODES = [
  { value: "to-date", label: "Timestamp → date" },
  { value: "to-timestamp", label: "Date → timestamp" },
] as const;

const UNITS = [
  { value: "auto", label: "Detect" },
  { value: "s", label: "Seconds" },
  { value: "ms", label: "Milliseconds" },
  { value: "us", label: "Microseconds" },
  { value: "ns", label: "Nanoseconds" },
] as const;

const DEFAULT_OPTIONS: TimestampOptions = { mode: "to-date", unit: "auto", assumeUtc: false };
const toDate = (o: TimestampOptions) => o.mode === "to-date";

function CurrentTimeButton({ options, load }: ToolbarExtraProps<TimestampOptions>) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        toDate(options) ? load(String(Math.floor(Date.now() / 1000)), { unit: "auto" }) : load(new Date().toISOString())
      }
    >
      <Clock aria-hidden="true" /> Use current time
    </Button>
  );
}

function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export default function TimestampConverterTool() {
  return (
    <TextTransformTool
      inputLabel={(o) => (toDate(o) ? "Unix timestamp" : "Date and time")}
      outputLabel={(o) => (toDate(o) ? "Date" : "Timestamp")}
      actionLabel="Convert"
      inputPlaceholder={(o) => (toDate(o) ? "1768469400" : "2026-01-15T09:30:00Z")}
      examples={TIMESTAMP_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Convert"
            value={options.mode}
            options={MODES}
            onChange={(mode) => setOptions({ ...options, mode })}
          />
          {toDate(options) ? (
            <SelectOption
              label="Unit"
              value={options.unit}
              options={UNITS}
              onChange={(unit) => setOptions({ ...options, unit })}
            />
          ) : (
            <CheckboxOption
              label="Treat dates without an offset as UTC"
              checked={options.assumeUtc}
              onChange={(assumeUtc) => setOptions({ ...options, assumeUtc })}
            />
          )}
        </>
      )}
      toolbarExtra={CurrentTimeButton}
      transform={(input, options) => convertTimestamp(input, options, Date.now(), browserTimeZone())}
    />
  );
}
