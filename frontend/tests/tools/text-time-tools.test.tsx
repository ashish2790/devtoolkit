import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TimestampConverterTool from "@/features/tools/date/timestamp-tool";
import { executeRegex } from "@/features/tools/text/regex";
import { TIMEOUT_ERROR, type RegexRunner } from "@/features/tools/text/regex-runner";
import { RegexTester } from "@/features/tools/text/regex-tester-tool";
import TextDiffTool from "@/features/tools/text/text-diff-tool";
import UuidGeneratorTool from "@/features/tools/text/uuid-generator-tool";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

/** Runs in-process for tests; the real tool uses a Web Worker with a time limit. */
const inlineRunner = (): RegexRunner => ({ run: async (r) => executeRegex(r), dispose: () => {} });

function blockNetwork() {
  const fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
  const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
  const beacon = vi.fn();
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });
  return () => {
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  };
}

describe("UUID Generator", () => {
  it("generates the requested number of UUIDs locally", async () => {
    const assertNoNetwork = blockNetwork();
    const user = userEvent.setup();
    render(<UuidGeneratorTool />);

    await user.click(screen.getByRole("button", { name: "Generate" }));
    const ids = value("UUIDs").split("\n");
    expect(ids).toHaveLength(5);
    expect(ids.every((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-4/.test(id))).toBe(true);

    await user.selectOptions(screen.getByRole("combobox", { name: "Version" }), "v7");
    await user.click(screen.getByRole("checkbox", { name: "Hyphens" }));
    await user.click(screen.getByRole("button", { name: "Generate" }));
    expect(value("UUIDs").split("\n")[0]).toMatch(/^[0-9a-f]{12}7[0-9a-f]{19}$/);
    assertNoNetwork();
  });

  it("validates the count", async () => {
    const user = userEvent.setup();
    render(<UuidGeneratorTool />);
    const count = screen.getByRole("spinbutton", { name: "How many" });
    await user.clear(count);
    await user.type(count, "5000");
    await user.click(screen.getByRole("button", { name: "Generate" }));
    expect(screen.getByRole("alert")).toHaveTextContent("from 1 to 1000");
    expect(count).toHaveAttribute("aria-invalid", "true");
  });
});

describe("Regex Tester", () => {
  it("highlights matches and lists capture groups as you type", async () => {
    const assertNoNetwork = blockNetwork();
    const user = userEvent.setup();
    const { container } = render(<RegexTester createRunner={inlineRunner} />);

    await user.click(screen.getByRole("textbox", { name: "Pattern" }));
    await user.paste(String.raw`(\d{4})-(\d{2})`);
    await user.click(screen.getByRole("textbox", { name: "Test text" }));
    await user.paste("from 2026-01 to 2026-03");

    expect(await screen.findByText("2 matches.")).toBeInTheDocument();
    expect(Array.from(container.querySelectorAll("mark"), (m) => m.textContent)).toEqual(["2026-01", "2026-03"]);
    const table = screen.getByRole("table", { name: "Matches and capture groups" });
    expect(within(table).getByText(/\$1: 2026\s+\$2: 01/)).toBeInTheDocument();
    assertNoNetwork();
  });

  it("explains invalid patterns and flags on the right field", async () => {
    const user = userEvent.setup();
    render(<RegexTester createRunner={inlineRunner} />);
    const pattern = screen.getByRole("textbox", { name: "Pattern" });
    await user.click(pattern);
    await user.paste("(unclosed");
    await waitFor(() => expect(pattern).toHaveAttribute("aria-invalid", "true"));

    const flags = screen.getByRole("textbox", { name: "Flags" });
    await user.clear(flags);
    await user.type(flags, "gx");
    expect(flags).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(/can only contain/)).toBeInTheDocument();
  });

  it("reports patterns that were stopped for running too long", async () => {
    const user = userEvent.setup();
    const slowRunner = (): RegexRunner => ({ run: async () => ({ ok: false, error: TIMEOUT_ERROR }), dispose: () => {} });
    render(<RegexTester createRunner={slowRunner} />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "catastrophic");
    expect(await screen.findByText(/was stopped/)).toBeInTheDocument();
  });
});

describe("Unix Timestamp Converter", () => {
  it("converts examples and inserts the current time", async () => {
    const assertNoNetwork = blockNetwork();
    const user = userEvent.setup();
    render(<TimestampConverterTool />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "millis");
    expect(value("Date")).toContain("UTC: 2026-01-15T09:30:00.000Z");

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "offset");
    expect(screen.getByRole("combobox", { name: "Convert" })).toHaveValue("to-timestamp");
    expect(value("Timestamp")).toContain("Unix seconds: 1768469400");

    await user.selectOptions(screen.getByRole("combobox", { name: "Convert" }), "to-date");
    await user.click(screen.getByRole("button", { name: "Use current time" }));
    expect(value("Unix timestamp")).toMatch(/^\d{10}$/);
    expect(value("Date")).toMatch(/Relative: (now|\d+ seconds? ago)/);
    assertNoNetwork();
  });
});

describe("Text Diff", () => {
  it("compares an example side by side and offers a patch", async () => {
    const assertNoNetwork = blockNetwork();
    const user = userEvent.setup();
    render(<TextDiffTool />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "spring-config");
    expect(screen.getByText("5 lines added, 3 removed, 5 unchanged.")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Line-by-line comparison" });
    expect(within(table).getByText("port: 8081", { exact: false })).toBeInTheDocument();
    expect(within(table).getAllByText("Added:").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await navigator.clipboard.readText()).toContain("+  port: 8081");
    assertNoNetwork();
  });

  it("reports identical texts and supports swapping", async () => {
    const user = userEvent.setup();
    render(<TextDiffTool />);
    await user.click(screen.getByRole("textbox", { name: "Original text" }));
    await user.paste("same");
    await user.click(screen.getByRole("textbox", { name: "Changed text" }));
    await user.paste("same");
    await user.click(screen.getByRole("button", { name: "Compare" }));
    expect(screen.getByText("No differences")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();

    await user.clear(screen.getByRole("textbox", { name: "Changed text" }));
    await user.paste("other");
    await user.click(screen.getByRole("button", { name: "Swap" }));
    expect(value("Original text")).toBe("other");
    expect(value("Changed text")).toBe("same");
  });
});
