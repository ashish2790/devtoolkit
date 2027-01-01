import type { ReactNode } from "react";
import type { ToolExecution } from "../registry/types";
import type { ToolContent } from "../seo";

const PROCESSING: Record<ToolExecution, string> = {
  browser: "This tool runs entirely in your browser. What you paste is processed on your device and is not sent to DevToolkit or anyone else.",
  server: "This tool sends your input to the DevToolkit server to process it. Do not paste secrets or personal data.",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <h2 id={id} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Server-rendered guide below the tool: what it does, steps, example, troubleshooting and privacy. */
export function ToolGuide({ name, execution, content }: { name: string; execution: ToolExecution; content: ToolContent }) {
  return (
    <div className="grid max-w-3xl gap-10">
      <Section id="about-heading" title={`What the ${name} does`}>
        {content.about.map((p) => (
          <p key={p} className="text-muted-foreground">
            {p}
          </p>
        ))}
      </Section>

      <Section id="how-to-heading" title="How to use it">
        <ol className="grid list-decimal gap-2 pl-6 text-muted-foreground marker:text-foreground">
          {content.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </Section>

      {content.example && (
        <Section id="example-heading" title="Example">
          <div className="grid gap-3 md:grid-cols-2">
            <figure className="grid gap-1">
              <figcaption className="text-sm font-medium">Input</figcaption>
              <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-sm">{content.example.input}</pre>
            </figure>
            <figure className="grid gap-1">
              <figcaption className="text-sm font-medium">Output</figcaption>
              <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-sm">{content.example.output}</pre>
            </figure>
          </div>
          {content.example.note && <p className="text-sm text-muted-foreground">{content.example.note}</p>}
        </Section>
      )}

      <Section id="troubleshooting-heading" title="Common problems">
        <dl className="grid gap-4">
          {content.troubleshooting.map((t) => (
            <div key={t.problem} className="grid gap-1">
              <dt className="font-medium">{t.problem}</dt>
              <dd className="text-muted-foreground">{t.fix}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="privacy-heading" title="Privacy and processing">
        <p className="text-muted-foreground">{PROCESSING[execution]}</p>
        {content.privacy && <p className="text-muted-foreground">{content.privacy}</p>}
      </Section>
    </div>
  );
}

/** Questions and answers, rendered as visible text so any structured data matches the page. */
export function ToolFaqs({ faqs }: { faqs: ToolContent["faqs"] }) {
  return (
    <div className="max-w-3xl">
      <Section id="faq-heading" title="Frequently asked questions">
        <dl className="grid gap-4">
          {faqs.map((f) => (
            <div key={f.question} className="grid gap-1">
              <dt className="font-medium">{f.question}</dt>
              <dd className="text-muted-foreground">{f.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
