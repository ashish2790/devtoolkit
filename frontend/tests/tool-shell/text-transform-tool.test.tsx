import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CheckboxOption } from "@/components/tool-shell/tool-options";
import {
  RESET_CONFIRM_THRESHOLD,
  TextTransformTool,
  type TextTransformToolProps,
} from "@/components/tool-shell/text-transform-tool";
import type { ToolResult } from "@/components/tool-shell/types";
import { expectNoAxeViolations } from "../axe";

type Options = { reverse: boolean };

const upper = (input: string, { reverse }: Options): ToolResult => ({
  ok: true,
  output: reverse ? input.toUpperCase().split("").reverse().join("") : input.toUpperCase(),
  message: "Converted.",
});

function renderTool(props: Partial<TextTransformToolProps<Options>> = {}) {
  return render(
    <TextTransformTool<Options>
      inputLabel="Input"
      outputLabel="Output"
      actionLabel="Convert"
      defaultOptions={{ reverse: false }}
      transform={upper}
      {...props}
    />,
  );
}

const input = () => screen.getByRole("textbox", { name: "Input" });
const output = () => screen.getByRole("textbox", { name: "Output" });

describe("TextTransformTool", () => {
  it("disables the action until there is input", async () => {
    const user = userEvent.setup();
    renderTool();
    expect(screen.getByRole("button", { name: "Convert" })).toBeDisabled();
    await user.type(input(), "abc");
    expect(screen.getByRole("button", { name: "Convert" })).toBeEnabled();
  });

  it("runs the transform and announces the result", async () => {
    const user = userEvent.setup();
    renderTool();
    await user.type(input(), "hello");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    expect(output()).toHaveValue("HELLO");
    expect(screen.getByText("Converted.")).toBeInTheDocument();
  });

  it("runs with Ctrl+Enter from the input", async () => {
    const user = userEvent.setup();
    renderTool();
    await user.type(input(), "hi");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(output()).toHaveValue("HI");
  });

  it("shows tool errors on the input and clears stale output", async () => {
    const user = userEvent.setup();
    let fail = false;
    renderTool({
      transform: (value) => (fail ? { ok: false, error: "Bad input on line 2" } : { ok: true, output: value }),
    });
    await user.type(input(), "x");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    expect(output()).toHaveValue("x");

    fail = true;
    await user.click(screen.getByRole("button", { name: "Convert" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Bad input on line 2");
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(output()).toHaveValue("");
  });

  it("turns unexpected exceptions into a generic message", async () => {
    const user = userEvent.setup();
    renderTool({
      transform: () => {
        throw new Error("internal detail");
      },
    });
    await user.type(input(), "x");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong while processing the input.");
    expect(screen.queryByText(/internal detail/)).not.toBeInTheDocument();
  });

  it("enforces the input size limit before transforming", async () => {
    const user = userEvent.setup();
    const transform = vi.fn(upper);
    renderTool({ maxInputLength: 5, transform });
    await user.type(input(), "123456");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/too large/);
    expect(transform).not.toHaveBeenCalled();
  });

  it("loads an example and runs it", async () => {
    const user = userEvent.setup();
    renderTool({ examples: [{ id: "greeting", label: "Greeting", input: "hello" }] });
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "greeting");
    expect(input()).toHaveValue("hello");
    expect(output()).toHaveValue("HELLO");
  });

  it("re-runs when options change after a result is shown", async () => {
    const user = userEvent.setup();
    renderTool({
      renderOptions: (options, setOptions) => (
        <CheckboxOption
          label="Reverse"
          checked={options.reverse}
          onChange={(reverse) => setOptions({ ...options, reverse })}
        />
      ),
    });
    await user.type(input(), "abc");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    await user.click(screen.getByRole("checkbox", { name: "Reverse" }));
    expect(output()).toHaveValue("CBA");
  });

  it("shows a busy state only for asynchronous transforms", async () => {
    const user = userEvent.setup();
    let resolve!: (r: ToolResult) => void;
    renderTool({ transform: () => new Promise<ToolResult>((r) => (resolve = r)) });
    await user.type(input(), "x");
    await user.click(screen.getByRole("button", { name: "Convert" }));

    expect(screen.getByRole("button", { name: "Convert" })).toHaveAttribute("aria-busy", "true");
    resolve({ ok: true, output: "done" });
    await waitFor(() => expect(output()).toHaveValue("done"));
    expect(screen.getByRole("button", { name: "Convert" })).not.toHaveAttribute("aria-busy");
  });

  it("resets small inputs immediately and returns focus to the input", async () => {
    const user = userEvent.setup();
    renderTool();
    await user.type(input(), "abc");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(input()).toHaveValue("");
    expect(output()).toHaveValue("");
    expect(input()).toHaveFocus();
  });

  it("asks before clearing substantial input", async () => {
    const user = userEvent.setup();
    renderTool();
    await user.click(input());
    await user.paste("x".repeat(RESET_CONFIRM_THRESHOLD + 1));

    await user.click(screen.getByRole("button", { name: "Reset" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(input()).toHaveValue("x".repeat(RESET_CONFIRM_THRESHOLD + 1));

    await user.click(screen.getByRole("button", { name: "Reset" }));
    await user.click(await screen.findByRole("button", { name: "Clear" }));
    expect(input()).toHaveValue("");
    await waitFor(() => expect(input()).toHaveFocus());
  });

  it("copies the output to the clipboard", async () => {
    const user = userEvent.setup();
    renderTool();
    expect(screen.getByRole("button", { name: "Copy" })).toBeDisabled();
    await user.type(input(), "copy me");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await navigator.clipboard.readText()).toBe("COPY ME");
  });

  it("downloads the output as a local file", async () => {
    const user = userEvent.setup();
    let blob: Blob | undefined;
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn((b: Blob) => {
        blob = b;
        return "blob:mock";
      }),
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    let downloaded = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloaded = this.download;
    });

    renderTool({ download: { filename: "result.txt", mimeType: "text/plain" } });
    await user.type(input(), "save");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    await user.click(screen.getByRole("button", { name: "Download" }));

    expect(downloaded).toBe("result.txt");
    expect(await blob!.text()).toBe("SAVE");
  });

  it("has no detectable accessibility violations", async () => {
    const user = userEvent.setup();
    const { container } = renderTool({ examples: [{ id: "a", label: "A", input: "a" }] });
    await user.type(input(), "x");
    await user.click(screen.getByRole("button", { name: "Convert" }));
    await expectNoAxeViolations(container);
  });
});
