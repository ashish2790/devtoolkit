import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToolFaqs, ToolGuide } from "@/features/tools/components/tool-guide";
import { getToolContent } from "@/features/tools/seo";
import { expectNoAxeViolations } from "../axe";

describe("ToolGuide", () => {
  it("renders every section with headings, steps, example and privacy text", async () => {
    const content = getToolContent("base64")!;
    const { container } = render(<ToolGuide name="Base64 Encoder / Decoder" execution="browser" content={content} />);

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "What the Base64 Encoder / Decoder does",
      "How to use it",
      "Example",
      "Common problems",
      "Privacy and processing",
    ]);

    const steps = within(screen.getByRole("region", { name: "How to use it" })).getAllByRole("listitem");
    expect(steps.map((s) => s.textContent)).toEqual(content.steps);
    expect(screen.getByText("SGVsbG8sIHdvcmxk")).toBeInTheDocument();
    expect(screen.getByText(/runs entirely in your browser/)).toBeInTheDocument();
    expect(screen.getByText(content.privacy!)).toBeInTheDocument();

    await expectNoAxeViolations(container);
  });

  it("leaves out the example section when a tool has none", () => {
    render(<ToolGuide name="JWT Decoder" execution="browser" content={getToolContent("jwt-inspector")!} />);
    expect(screen.queryByRole("heading", { name: "Example" })).not.toBeInTheDocument();
  });
});

describe("ToolFaqs", () => {
  it("shows each question with its answer", async () => {
    const { faqs } = getToolContent("uuid")!;
    const { container } = render(<ToolFaqs faqs={faqs} />);
    expect(screen.getByRole("heading", { name: "Frequently asked questions" })).toBeInTheDocument();
    for (const f of faqs) {
      expect(screen.getByText(f.question)).toBeInTheDocument();
      expect(screen.getByText(f.answer)).toBeInTheDocument();
    }
    await expectNoAxeViolations(container);
  });
});
