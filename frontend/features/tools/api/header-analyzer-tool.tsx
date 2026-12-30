"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { analyzeHeaders, type HeaderOptions } from "./headers";

export const HEADER_EXAMPLES: readonly ToolExample<HeaderOptions>[] = [
  {
    id: "weak-response",
    label: "Response with weak security headers",
    input:
      "HTTP/1.1 200 OK\nServer: nginx/1.18.0\nX-Powered-By: Express\nContent-Type: text/html\nCache-Control: public, max-age=600\nSet-Cookie: SESSION=8f2c1d; Path=/\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true",
  },
  {
    id: "good-response",
    label: "Hardened API response",
    input:
      "HTTP/2 200\ncontent-type: application/json\nstrict-transport-security: max-age=63072000; includeSubDomains; preload\ncontent-security-policy: default-src 'none'; frame-ancestors 'none'\nx-content-type-options: nosniff\nreferrer-policy: no-referrer\ncache-control: no-store\nset-cookie: SESSION=abc123; Path=/; Secure; HttpOnly; SameSite=Lax",
  },
  {
    id: "request",
    label: "Request headers with credentials",
    input:
      "GET /v1/orders HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJhbGciOiJIUzI1NiJ9.e30.sig\nAccept: application/json\nCookie: SESSION=abc123; theme=dark",
  },
];

const DEFAULT_OPTIONS: HeaderOptions = { redact: true };

export default function HeaderAnalyzerTool() {
  return (
    <TextTransformTool
      inputLabel="HTTP headers"
      outputLabel="Analysis"
      actionLabel="Analyze"
      inputPlaceholder={"HTTP/1.1 200 OK\nContent-Type: application/json\n..."}
      inputDescription="Paste response or request headers, for example from browser DevTools or curl -i. Nothing is sent anywhere."
      examples={HEADER_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <CheckboxOption label="Redact secrets" checked={options.redact} onChange={(redact) => setOptions({ ...options, redact })} />
      )}
      transform={analyzeHeaders}
    />
  );
}
