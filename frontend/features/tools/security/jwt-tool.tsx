"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import type { ToolExample } from "@/components/tool-shell/types";
import { base64UrlEncodeText } from "@/lib/base64";
import { decodeJwt } from "./jwt";

/** Builds an illustrative token. The signature segment is a placeholder, not a real signature. */
function sampleToken(header: object, payload: object): string {
  return [
    base64UrlEncodeText(JSON.stringify(header)),
    base64UrlEncodeText(JSON.stringify(payload)),
    base64UrlEncodeText("example-signature"),
  ].join(".");
}

export const JWT_EXAMPLES: readonly ToolExample[] = [
  {
    id: "access-token",
    label: "OAuth access token",
    input: sampleToken(
      { alg: "RS256", typ: "JWT", kid: "2026-01" },
      {
        iss: "https://auth.example.com",
        sub: "user-1042",
        aud: "orders-api",
        scope: "orders:read orders:write",
        iat: 1767225600,
        exp: 1767229200,
      },
    ),
  },
  {
    id: "alg-none",
    label: 'Unsigned token (alg "none")',
    input: `${base64UrlEncodeText(JSON.stringify({ alg: "none", typ: "JWT" }))}.${base64UrlEncodeText(
      JSON.stringify({ sub: "attacker", admin: true }),
    )}.`,
  },
];

export default function JwtDecoderTool() {
  return (
    <TextTransformTool<Record<string, never>>
      inputLabel="JWT"
      outputLabel="Decoded token"
      actionLabel="Decode"
      inputPlaceholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
      inputDescription='Paste a token, with or without the "Bearer " prefix. Treat real tokens as secrets.'
      examples={JWT_EXAMPLES}
      defaultOptions={{}}
      transform={(input) => decodeJwt(input, Date.now())}
    />
  );
}
