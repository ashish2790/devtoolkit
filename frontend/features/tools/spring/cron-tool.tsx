"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { explainCron, type CronOptions } from "./cron";

export const CRON_EXAMPLES: readonly ToolExample<CronOptions>[] = [
  { id: "every-5-min", label: "Every 5 minutes", input: "0 */5 * * * *", options: { dialect: "spring" } },
  { id: "weekdays-0930", label: "Weekdays at 09:30", input: "0 30 9 * * MON-FRI", options: { dialect: "spring" } },
  { id: "business-hours", label: "Every 15 minutes during business hours", input: "0 */15 9-17 * * MON-FRI", options: { dialect: "spring" } },
  { id: "month-end", label: "Last day of the month at 23:00", input: "0 0 23 L * *", options: { dialect: "spring" } },
  { id: "second-monday", label: "Second Monday of the month at 08:00", input: "0 0 8 * * MON#2", options: { dialect: "spring" } },
  { id: "daily-macro", label: "@daily (midnight)", input: "@daily", options: { dialect: "spring" } },
  { id: "unix-nightly", label: "Unix: nightly backup at 02:15", input: "15 2 * * *", options: { dialect: "unix" } },
];

const DIALECTS = [
  { value: "spring", label: "Spring @Scheduled (6 fields)" },
  { value: "unix", label: "Unix crontab (5 fields)" },
] as const;

const ZONES = [
  { value: "local", label: "My time zone" },
  { value: "utc", label: "UTC" },
] as const;

const DEFAULT_OPTIONS: CronOptions = { dialect: "spring", zone: "local" };

function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "local time";
  } catch {
    return "local time";
  }
}

export default function CronTool() {
  return (
    <TextTransformTool
      inputLabel="Cron expression"
      outputLabel="Explanation and next runs"
      actionLabel="Explain"
      inputPlaceholder={(o) => (o.dialect === "spring" ? "0 0 9 * * MON-FRI" : "0 9 * * 1-5")}
      inputDescription="Pick a common schedule from the examples or type your own. Spring supports L, W, # and macros like @daily."
      examples={CRON_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Format"
            value={options.dialect}
            options={DIALECTS}
            onChange={(dialect) => setOptions({ ...options, dialect })}
          />
          <SelectOption
            label="Show times in"
            value={options.zone}
            options={ZONES}
            onChange={(zone) => setOptions({ ...options, zone })}
          />
        </>
      )}
      transform={(input, options) => explainCron(input, options, new Date(), browserTimeZone())}
      maxInputLength={200}
    />
  );
}
