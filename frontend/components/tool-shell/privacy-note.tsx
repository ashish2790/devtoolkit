import { Server, ShieldCheck } from "lucide-react";
import type { ToolExecution } from "@/features/tools/registry";

/** Claims browser-only processing only for tools registered with execution "browser". */
export function PrivacyNote({ execution }: { execution: ToolExecution }) {
  const browser = execution === "browser";
  const Icon = browser ? ShieldCheck : Server;
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <Icon className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
      {browser
        ? "Processing happens in your browser. Your input is not uploaded or stored."
        : "This tool sends your input to DevToolkit's servers to process it."}
    </p>
  );
}
