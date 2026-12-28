import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import JsonFormatterTool from "@/features/tools/json/json-formatter-tool";

const input = () => screen.getByRole("textbox", { name: "JSON input" });
const output = () => screen.getByRole("textbox", { name: "Formatted JSON" });
const value = () => (output() as HTMLTextAreaElement).value;

describe("JSON Formatter tool", () => {
  it("formats an example with the chosen indentation and key order", async () => {
    const user = userEvent.setup();
    render(<JsonFormatterTool />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "api-response");
    expect(value()).toContain('\n  "user": {\n    "name": "Ada Lovelace"');

    await user.selectOptions(screen.getByRole("combobox", { name: "Indent" }), "4");
    expect(value()).toContain('\n    "user": {');

    await user.click(screen.getByRole("checkbox", { name: "Sort keys" }));
    expect(value().indexOf('"createdAt"')).toBeLessThan(value().indexOf('"id"'));
  });

  it("points to the line of a syntax error", async () => {
    const user = userEvent.setup();
    render(<JsonFormatterTool />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "invalid");
    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid JSON at line 3/);
    expect(input()).toHaveAttribute("aria-invalid", "true");
  });

  it("processes input without any network request", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
    const beacon = vi.fn();
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });

    const user = userEvent.setup();
    render(<JsonFormatterTool />);
    await user.click(input());
    await user.paste('{"secret":"do-not-send"}');
    await user.click(screen.getByRole("button", { name: "Format" }));

    expect(output()).toHaveValue('{\n  "secret": "do-not-send"\n}');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });
});
