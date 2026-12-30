import type { ComponentType } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SqlChecklistTool from "@/features/tools/sql/sql-checklist-tool";
import SqlFormatterTool from "@/features/tools/sql/sql-formatter-tool";
import SqlInsertTool from "@/features/tools/sql/sql-insert-tool";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

async function loadExample(id: string) {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), id);
  return user;
}

describe("SQL Formatter", () => {
  it("formats an example after lazy-loading the formatter", async () => {
    render(<SqlFormatterTool />);
    await loadExample("report");
    await waitFor(() => expect(value("Formatted SQL")).toMatch(/^WITH\n/));
  });
});

describe("JSON and CSV to SQL INSERT", () => {
  it("uses the example's table and switches database quoting", async () => {
    render(<SqlInsertTool />);
    const user = await loadExample("json");
    expect(value("SQL statements")).toContain('INSERT INTO "customers"');
    expect(value("SQL statements")).toContain("'Grace O''Hopper'");

    await user.selectOptions(screen.getByRole("combobox", { name: "Database" }), "mysql");
    expect(value("SQL statements")).toContain("INSERT INTO `customers`");
  });
});

describe("SQL Query Checklist", () => {
  it("reviews the example query", async () => {
    render(<SqlChecklistTool />);
    await loadExample("dangerous");
    expect(value("Checklist")).toContain("[High] UPDATE without WHERE");
  });
});

describe.each<[string, ComponentType, string, string, string, string]>([
  ["SQL Formatter", SqlFormatterTool, "SQL", "Formatted SQL", "Format", "select secret from vault"],
  ["SQL INSERT", SqlInsertTool, "JSON or CSV", "SQL statements", "Generate", '[{"secret": "value"}]'],
  ["SQL Checklist", SqlChecklistTool, "SQL query", "Checklist", "Check", "select secret from vault"],
])("%s privacy", (_name, Tool, inputLabel, outputLabel, action, sample) => {
  it("processes input without any network request", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
    const beacon = vi.fn();
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });

    const user = userEvent.setup();
    render(<Tool />);
    await user.click(screen.getByRole("textbox", { name: inputLabel }));
    await user.paste(sample);
    await user.click(screen.getByRole("button", { name: action }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: outputLabel })).not.toHaveValue(""));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });
});
