"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption, TextOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { analyzeLogs, type LogOptions } from "./logs";

export const LOG_EXAMPLES: readonly ToolExample<LogOptions>[] = [
  {
    id: "json",
    label: "JSON lines (Logstash/ECS)",
    input: [
      '{"@timestamp":"2026-03-01T10:15:30.120Z","level":"INFO","logger_name":"c.e.orders.OrderController","thread_name":"http-nio-8080-exec-1","traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"00f067aa0ba902b7","message":"Creating order","orderId":42}',
      '{"@timestamp":"2026-03-01T10:15:30.410Z","level":"WARN","logger_name":"c.e.payments.PaymentClient","traceId":"4bf92f3577b34da6a3ce929d0e0e4736","spanId":"b7ad6b7169203331","message":"Retrying payment call","attempt":2}',
      '{"@timestamp":"2026-03-01T10:15:31.002Z","log":{"level":"error","logger":"c.e.payments.PaymentClient"},"trace":{"id":"4bf92f3577b34da6a3ce929d0e0e4736"},"message":"Payment failed","error":{"type":"java.net.SocketTimeoutException"}}',
      '{"@timestamp":"2026-03-01T10:15:32.000Z","level":"INFO","logger_name":"c.e.health.HealthLogger","traceId":"a1b2c3d4e5f60718293a4b5c6d7e8f90","message":"Health check OK"}',
    ].join("\n"),
  },
  {
    id: "spring",
    label: "Spring Boot console with stack trace",
    input: [
      "2026-03-01T10:15:30.123+01:00  INFO 12345 --- [orders] [           main] c.e.orders.OrdersApplication             : Started OrdersApplication in 2.41 seconds",
      "2026-03-01T10:15:35.551+01:00 ERROR 12345 --- [orders] [nio-8080-exec-3] [4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7] c.e.orders.OrderService                  : Order 42 failed",
      "java.lang.IllegalStateException: Inventory unavailable",
      "\tat com.example.orders.OrderService.place(OrderService.java:57)",
      "\tat com.example.orders.OrderController.create(OrderController.java:31)",
      "2026-03-01T10:15:36.002+01:00  WARN 12345 --- [orders] [nio-8080-exec-4] c.e.orders.RateLimiter                   : Client 10.0.0.7 is close to the rate limit",
    ].join("\n"),
  },
  {
    id: "logfmt",
    label: "logfmt",
    input: [
      'time=2026-03-01T10:15:30Z level=info msg="request completed" method=GET path=/v1/orders status=200 duration_ms=12 trace_id=4bf92f3577b34da6a3ce929d0e0e4736',
      'time=2026-03-01T10:15:31Z level=error msg="upstream timeout" method=POST path=/v1/payments status=504 duration_ms=5000 trace_id=4bf92f3577b34da6a3ce929d0e0e4736',
    ].join("\n"),
  },
];

const FORMATS = [
  { value: "auto", label: "Detect" },
  { value: "json", label: "JSON lines" },
  { value: "spring", label: "Spring Boot / Logback" },
  { value: "logfmt", label: "logfmt" },
] as const;

const LEVELS = [
  { value: "all", label: "All" },
  { value: "debug", label: "DEBUG and above" },
  { value: "info", label: "INFO and above" },
  { value: "warn", label: "WARN and above" },
  { value: "error", label: "ERROR and above" },
] as const;

const OUTPUTS = [
  { value: "table", label: "Table" },
  { value: "json", label: "JSON" },
] as const;

const DEFAULT_OPTIONS: LogOptions = { format: "auto", level: "all", output: "table", trace: "" };

export default function LogParserTool() {
  return (
    <TextTransformTool
      inputLabel="Log lines"
      outputLabel="Parsed logs"
      actionLabel="Parse"
      inputPlaceholder={'{"@timestamp":"...","level":"INFO","message":"..."}'}
      inputDescription="Paste JSON, logfmt or Spring Boot console logs. Stack trace lines stay with their entry. Logs never leave your browser."
      examples={LOG_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption label="Format" value={options.format} options={FORMATS} onChange={(format) => setOptions({ ...options, format })} />
          <SelectOption label="Level" value={options.level} options={LEVELS} onChange={(level) => setOptions({ ...options, level })} />
          <TextOption label="Trace ID" value={options.trace} placeholder="Filter by trace ID" onChange={(trace) => setOptions({ ...options, trace })} />
          <SelectOption label="Output" value={options.output} options={OUTPUTS} onChange={(output) => setOptions({ ...options, output })} />
        </>
      )}
      transform={analyzeLogs}
      download={(o) => (o.output === "json" ? { filename: "logs.json", mimeType: "application/json" } : { filename: "logs.txt", mimeType: "text/plain" })}
      maxInputLength={2_000_000}
    />
  );
}
