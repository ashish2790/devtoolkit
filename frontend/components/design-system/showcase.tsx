"use client";

import * as React from "react";
import { Copy, Download, Play, RotateCcw } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const swatches = [
  "background",
  "card",
  "primary",
  "secondary",
  "muted",
  "accent",
  "destructive",
  "success",
  "border",
  "input",
  "ring",
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function DesignSystemShowcase() {
  const [json, setJson] = React.useState('{ "name": "DevToolkit" ');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  function validate() {
    try {
      JSON.parse(json);
      setError(null);
      toast.success("Valid JSON");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid JSON");
    }
  }

  function simulateLoad() {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1500);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Design system</h1>
        <Section title="Typography">
          <div className="grid gap-3">
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl">Display / H1</p>
            <p className="text-2xl font-semibold tracking-tight">Heading / H2</p>
            <p className="text-lg font-semibold">Heading / H3</p>
            <p className="max-w-prose">
              Body text. Paste input, run the tool and copy the result. Processing happens in your
              browser.
            </p>
            <p className="text-sm text-muted-foreground">Muted supporting text.</p>
            <code className="w-fit rounded-md bg-muted px-2 py-1 font-mono text-sm">
              {'{ "mono": true }'}
            </code>
          </div>
        </Section>

        <Section title="Color tokens">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {swatches.map((name) => (
              <li key={name} className="grid gap-1.5 text-sm">
                <span
                  className="h-14 rounded-lg border shadow-card"
                  style={{ background: `var(--${name})` }}
                />
                <span className="font-mono text-xs text-muted-foreground">--{name}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>
              <Play aria-hidden="true" /> Run
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">
              <Copy aria-hidden="true" /> Copy
            </Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">
              <RotateCcw aria-hidden="true" /> Reset
            </Button>
            <Button variant="link">Link</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button variant="outline" size="icon" aria-label="Download">
              <Download aria-hidden="true" />
            </Button>
            <Button disabled>Disabled</Button>
            <Button loading>Saving</Button>
          </div>
        </Section>

        <Section title="Inputs and validation">
          <div className="grid gap-6 md:grid-cols-2">
            <Field label="Name" description="Shown on your account.">
              {(p) => <Input placeholder="Ada Lovelace" {...p} />}
            </Field>
            <Field label="Disabled">{(p) => <Input disabled value="Read only" readOnly {...p} />}</Field>
            <Field
              label="JSON input"
              description="Validated locally. Nothing is sent to a server."
              error={error}
              className="md:col-span-2"
            >
              {(p) => (
                <Textarea
                  className="font-mono"
                  value={json}
                  onChange={(e) => setJson(e.target.value)}
                  spellCheck={false}
                  {...p}
                />
              )}
            </Field>
          </div>
          <div className="flex gap-3">
            <Button onClick={validate}>Validate</Button>
          </div>
        </Section>

        <Section title="States">
          <div className="grid gap-3 md:grid-cols-3">
            <Alert title="Empty">Paste or upload input to get started.</Alert>
            <Alert variant="success" title="Formatted">Output is ready to copy.</Alert>
            <Alert variant="error" title="Invalid JSON">Unexpected token at line 2, column 5.</Alert>
          </div>
          <div className="grid gap-3">
            <div>
              <Button variant="outline" onClick={simulateLoad} disabled={loading}>
                Simulate loading
              </Button>
            </div>
            <div aria-busy={loading} aria-live="polite" className="grid gap-2">
              {loading ? (
                <>
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Content loaded.</p>
              )}
            </div>
          </div>
        </Section>

        <Section title="Tabs">
          <Tabs defaultValue="input">
            <TabsList aria-label="Workspace panels">
              <TabsTrigger value="input">Input</TabsTrigger>
              <TabsTrigger value="output">Output</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="input" className="p-1 text-sm">Input panel</TabsContent>
            <TabsContent value="output" className="p-1 text-sm">Output panel</TabsContent>
            <TabsContent value="settings" className="p-1 text-sm">Settings panel</TabsContent>
          </Tabs>
        </Section>

        <Section title="Dialog and toast">
          <div className="flex flex-wrap gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Reset workspace</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Clear input and output?</DialogTitle>
                  <DialogDescription>
                    Your pasted content will be removed from this page. This cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="destructive" onClick={() => toast("Workspace cleared")}>
                      Clear
                    </Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={() => toast.success("Copied to clipboard")}>
              Success toast
            </Button>
            <Button variant="outline" onClick={() => toast.error("Clipboard access denied")}>
              Error toast
            </Button>
          </div>
        </Section>

        <Section title="Cards and elevation">
          <div className="grid gap-4 sm:grid-cols-3">
            {(["shadow-card", "shadow-raised", "shadow-overlay"] as const).map((s) => (
              <Card key={s} className={s}>
                <CardHeader>
                  <CardTitle>JSON Formatter</CardTitle>
                  <CardDescription>Format and validate JSON locally.</CardDescription>
                </CardHeader>
                <CardContent className="font-mono text-xs text-muted-foreground">{s}</CardContent>
                <CardFooter>
                  <Button size="sm" variant="secondary">
                    Open tool
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </Section>
    </div>
  );
}
