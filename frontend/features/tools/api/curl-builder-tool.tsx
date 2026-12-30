"use client";

import * as React from "react";
import { CopyButton } from "@/components/tool-shell/actions";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_CURL_FORM,
  HTTP_METHODS,
  buildRequest,
  render,
  type AuthType,
  type BodyType,
  type CurlForm,
  type OutputFormat,
} from "./curl";

const METHOD_OPTIONS = HTTP_METHODS.map((m) => ({ value: m, label: m }));

const BODY_TYPES = [
  { value: "none", label: "None" },
  { value: "json", label: "JSON" },
  { value: "form", label: "Form (key=value)" },
  { value: "raw", label: "Raw text" },
] as const;

const AUTH_TYPES = [
  { value: "none", label: "None" },
  { value: "bearer", label: "Bearer token" },
  { value: "basic", label: "Basic" },
] as const;

const FORMATS = [
  { value: "bash", label: "curl (bash, macOS, Linux)" },
  { value: "powershell", label: "curl.exe (PowerShell)" },
  { value: "cmd", label: "curl (Windows cmd)" },
  { value: "java", label: "Java HttpClient" },
  { value: "restclient", label: "Spring RestClient" },
] as const;

export const CURL_EXAMPLES: readonly { id: string; label: string; form: Partial<CurlForm> }[] = [
  {
    id: "get",
    label: "GET with bearer token",
    form: { method: "GET", url: "https://api.example.com/v1/orders?status=open", auth: "bearer", token: "YOUR_TOKEN" },
  },
  {
    id: "post-json",
    label: "POST JSON",
    form: {
      method: "POST",
      url: "https://api.example.com/v1/orders",
      headers: "Accept: application/json\nIdempotency-Key: 7f3c9a10",
      bodyType: "json",
      body: '{\n  "customerId": 42,\n  "items": [{ "sku": "A-100", "quantity": 2 }]\n}',
    },
  },
  {
    id: "form",
    label: "OAuth token request (form)",
    form: {
      method: "POST",
      url: "https://auth.example.com/oauth2/token",
      headers: "",
      bodyType: "form",
      body: "grant_type=client_credentials\nscope=orders.read",
      auth: "basic",
      username: "my-client",
      password: "my-secret",
    },
  },
];

export default function CurlBuilderTool() {
  const outputId = React.useId();
  const [form, setForm] = React.useState<CurlForm>(DEFAULT_CURL_FORM);
  const [format, setFormat] = React.useState<OutputFormat>("bash");
  const set = <K extends keyof CurlForm>(key: K, value: CurlForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const result = React.useMemo(() => (form.url.trim() ? buildRequest(form) : null), [form]);
  const rendered = result?.ok ? render(result.request, format) : null;

  function loadExample(id: string) {
    const example = CURL_EXAMPLES.find((e) => e.id === id);
    if (example) setForm({ ...DEFAULT_CURL_FORM, ...example.form });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-card">
        <SelectOption
          label="Load example"
          value={"" as string}
          options={[{ value: "", label: "Choose…" }, ...CURL_EXAMPLES.map((e) => ({ value: e.id, label: e.label }))]}
          onChange={loadExample}
        />
        <Button variant="outline" size="sm" onClick={() => setForm(DEFAULT_CURL_FORM)}>
          Clear
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid content-start gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <SelectOption label="Method" value={form.method} options={METHOD_OPTIONS} onChange={(v) => set("method", v)} />
            <Field label="URL" className="min-w-64 flex-1">
              {(p) => (
                <Input
                  value={form.url}
                  onChange={(e) => set("url", e.target.value)}
                  placeholder="https://api.example.com/v1/resource"
                  spellCheck={false}
                  autoComplete="off"
                  className="font-mono"
                  {...p}
                />
              )}
            </Field>
          </div>

          <Field label="Headers" description="One per line, as Name: value.">
            {(p) => (
              <Textarea
                value={form.headers}
                onChange={(e) => set("headers", e.target.value)}
                spellCheck={false}
                className="min-h-24 font-mono text-sm sm:text-sm"
                {...p}
              />
            )}
          </Field>

          <div className="flex flex-wrap items-center gap-4">
            <SelectOption label="Body" value={form.bodyType} options={BODY_TYPES} onChange={(v: BodyType) => set("bodyType", v)} />
            <SelectOption label="Authentication" value={form.auth} options={AUTH_TYPES} onChange={(v: AuthType) => set("auth", v)} />
          </div>

          {form.bodyType !== "none" && (
            <Field label="Request body" description={form.bodyType === "form" ? "One key=value per line. Values are URL-encoded by curl." : undefined}>
              {(p) => (
                <Textarea
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                  spellCheck={false}
                  className="min-h-32 font-mono text-sm sm:text-sm"
                  {...p}
                />
              )}
            </Field>
          )}

          {form.auth === "bearer" && (
            <Field label="Token">
              {(p) => (
                <Input value={form.token} onChange={(e) => set("token", e.target.value)} spellCheck={false} autoComplete="off" className="font-mono" {...p} />
              )}
            </Field>
          )}
          {form.auth === "basic" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Username">
                {(p) => <Input value={form.username} onChange={(e) => set("username", e.target.value)} autoComplete="off" {...p} />}
              </Field>
              <Field label="Password">
                {(p) => <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="off" {...p} />}
              </Field>
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            <CheckboxOption label="Follow redirects (-L)" checked={form.followRedirects} onChange={(v) => set("followRedirects", v)} />
            <CheckboxOption label="Show response headers (-i)" checked={form.includeHeaders} onChange={(v) => set("includeHeaders", v)} />
            <CheckboxOption label="Compressed" checked={form.compressed} onChange={(v) => set("compressed", v)} />
            <CheckboxOption label="Skip TLS checks (-k)" checked={form.insecure} onChange={(v) => set("insecure", v)} />
          </div>
        </div>

        <div className="grid content-start gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor={outputId}>Command</Label>
            <div className="flex flex-wrap items-center gap-2">
              <SelectOption label="Output" value={format} options={FORMATS} onChange={setFormat} />
              <CopyButton value={rendered?.code ?? ""} />
            </div>
          </div>
          <Textarea
            id={outputId}
            value={rendered?.code ?? ""}
            readOnly
            placeholder="Enter a URL to build the command."
            spellCheck={false}
            className="min-h-64 bg-muted/40 font-mono text-sm sm:text-sm"
          />
          {result && !result.ok && <Alert variant="error" title={result.error} />}
          {result?.ok && result.warnings.map((w) => <Alert key={w} title={w} />)}
          {rendered?.notes.map((n) => (
            <p key={n} className="text-sm text-muted-foreground">
              {n}
            </p>
          ))}
          <p className="text-sm text-muted-foreground">
            The command is built in your browser. Nothing is sent, and the request is never run.
          </p>
        </div>
      </div>
    </div>
  );
}
