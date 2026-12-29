import type { ComponentType } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CsvToJsonTool from "@/features/tools/json/csv-to-json-tool";
import JsonMinifierTool from "@/features/tools/json/json-minifier-tool";
import JsonToCsvTool from "@/features/tools/json/json-to-csv-tool";
import JsonValidatorTool from "@/features/tools/json/json-validator-tool";
import YamlJsonTool from "@/features/tools/json/yaml-json-tool";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

async function loadExample(id: string) {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), id);
  return user;
}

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

describe("JSON Validator", () => {
  it("summarizes valid JSON and explains invalid JSON", async () => {
    render(<JsonValidatorTool />);
    const user = await loadExample("valid");
    expect(value("Validation result")).toMatch(/^Valid JSON\nTop-level type: object\nKeys: 3/);

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "trailing-comma");
    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid JSON at line 4/);
  });
});

describe("JSON Minifier", () => {
  it("minifies and warns about large integers", async () => {
    render(<JsonMinifierTool />);
    const user = await loadExample("pretty");
    expect(value("Minified JSON")).not.toContain("\n");

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "large-id");
    expect(screen.getByText(/lost precision/)).toBeInTheDocument();
  });
});

describe("JSON to CSV", () => {
  it("converts examples and re-runs when the delimiter changes", async () => {
    render(<JsonToCsvTool />);
    const user = await loadExample("users");
    // Textareas normalize CRLF to LF in .value; the downloaded file keeps CRLF.
    expect(value("CSV output").split(/\r?\n/)[0]).toBe("id,name,email,team");

    await user.selectOptions(screen.getByRole("combobox", { name: "Delimiter" }), ";");
    expect(value("CSV output").split(/\r?\n/)[0]).toBe("id;name;email;team");
  });
});

describe("CSV to JSON", () => {
  it("converts examples with quoted fields", async () => {
    render(<CsvToJsonTool />);
    await loadExample("users");
    expect(JSON.parse(value("JSON output"))[1]).toEqual({
      id: 2,
      name: "Hopper, Grace",
      email: "grace@example.com",
      active: false,
    });
  });
});

describe("YAML JSON Converter", () => {
  it("converts YAML to JSON and swaps direction", async () => {
    render(<YamlJsonTool />);
    const user = await loadExample("kubernetes");
    expect(JSON.parse(value("JSON output")).spec.replicas).toBe(3);

    await user.click(screen.getByRole("button", { name: "Swap" }));
    expect(screen.getByRole("combobox", { name: "Convert" })).toHaveValue("json-to-yaml");
    expect(value("JSON input")).toContain('"apiVersion": "apps/v1"');
    expect(value("YAML output")).toContain("apiVersion: apps/v1");
  });
});

describe.each<[string, ComponentType, string, string]>([
  ["JSON Validator", JsonValidatorTool, "Validate", '{"token":"secret"}'],
  ["JSON Minifier", JsonMinifierTool, "Minify", '{"token":"secret"}'],
  ["JSON to CSV", JsonToCsvTool, "Convert", '[{"token":"secret"}]'],
  ["CSV to JSON", CsvToJsonTool, "Convert", "token\nsecret"],
  ["YAML JSON Converter", YamlJsonTool, "Convert", "token: secret"],
])("%s privacy", (_name, Tool, action, sample) => {
  it("processes input without any network request", async () => {
    const assertNoNetwork = blockNetwork();
    const user = userEvent.setup();
    render(<Tool />);
    await user.click(screen.getAllByRole("textbox")[0]);
    await user.paste(sample);
    await user.click(screen.getByRole("button", { name: action }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    assertNoNetwork();
  });
});
