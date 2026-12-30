import type { ComponentType } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CurlBuilderTool from "@/features/tools/api/curl-builder-tool";
import HeaderAnalyzerTool from "@/features/tools/api/header-analyzer-tool";
import OpenApiViewerTool from "@/features/tools/api/openapi-viewer-tool";
import CorrelationIdTool from "@/features/tools/microservices/correlation-id-tool";
import LogParserTool from "@/features/tools/microservices/log-parser-tool";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

const network = { fetch: vi.fn(), beacon: vi.fn(), xhrOpen: undefined as unknown as ReturnType<typeof vi.spyOn> };

beforeEach(() => {
  network.fetch = vi.fn();
  network.beacon = vi.fn();
  vi.stubGlobal("fetch", network.fetch);
  network.xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
  Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: network.beacon });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function expectNoNetwork() {
  expect(network.fetch).not.toHaveBeenCalled();
  expect(network.xhrOpen).not.toHaveBeenCalled();
  expect(network.beacon).not.toHaveBeenCalled();
}

describe("cURL Command Builder", () => {
  it("builds the command live and switches output format without sending anything", async () => {
    const user = userEvent.setup();
    render(<CurlBuilderTool />);
    expect(value("Command")).toBe("");

    await user.type(screen.getByRole("textbox", { name: "URL" }), "https://api.example.com/v1/orders");
    expect(value("Command")).toContain("curl -L");
    expect(value("Command")).toContain("'https://api.example.com/v1/orders'");

    await user.selectOptions(screen.getByRole("combobox", { name: "Output" }), "java");
    expect(value("Command")).toContain("HttpClient client = HttpClient.newBuilder()");
    expectNoNetwork();
  });

  it("loads an example and shows validation errors", async () => {
    const user = userEvent.setup();
    render(<CurlBuilderTool />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "post-json");
    expect(value("Command")).toContain("--data-raw");

    await user.clear(screen.getByRole("textbox", { name: "Request body" }));
    await user.type(screen.getByRole("textbox", { name: "Request body" }), "not json");
    expect(screen.getByRole("alert")).toHaveTextContent("The JSON body is invalid.");
    expect(value("Command")).toBe("");
  });
});

describe("HTTP Header Analyzer", () => {
  it("analyzes an example with secrets redacted", async () => {
    const user = userEvent.setup();
    render(<HeaderAnalyzerTool />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "request");
    expect(value("Analysis")).toContain("Authorization: Bearer …(redacted)");
    expect(value("Analysis")).not.toContain("eyJhbGci");
  });
});

describe("OpenAPI Viewer", () => {
  it("lists endpoints from the YAML example", async () => {
    const user = userEvent.setup();
    render(<OpenApiViewerTool />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "openapi3");
    expect(value("API overview")).toContain("Orders API 1.4.0 (OpenAPI 3.0.3)");
    expect(value("API overview")).toContain("Responses: 201 Order, 400 Problem");
  });
});

describe("Structured Log Parser", () => {
  it("parses the Spring Boot example and filters by level", async () => {
    const user = userEvent.setup();
    render(<LogParserTool />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "spring");
    expect(value("Parsed logs")).toContain("trace=4bf92f3577b34da6a3ce929d0e0e4736");
    expect(value("Parsed logs")).toContain("    java.lang.IllegalStateException: Inventory unavailable");

    await user.selectOptions(screen.getByRole("combobox", { name: "Level" }), "error");
    expect(value("Parsed logs")).not.toContain("Started OrdersApplication");
  });
});

describe("Correlation ID Generator", () => {
  it("generates traceparent IDs and validates pasted ones", async () => {
    const user = userEvent.setup();
    render(<CorrelationIdTool />);
    await user.click(screen.getByRole("button", { name: "Generate" }));
    const ids = value("Correlation IDs").split("\n");
    expect(ids).toHaveLength(5);
    for (const id of ids) expect(id).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);

    await user.type(screen.getByRole("textbox", { name: "Check a traceparent" }), ids[0]);
    expect(screen.getByText(/^Valid\. Trace ID/)).toBeInTheDocument();
    expectNoNetwork();
  });
});

describe.each<[string, ComponentType, string, string, string, string]>([
  ["Header Analyzer", HeaderAnalyzerTool, "HTTP headers", "Analysis", "Analyze", "Authorization: Bearer secret"],
  ["OpenAPI Viewer", OpenApiViewerTool, "OpenAPI document", "API overview", "View", '{"openapi":"3.0.0","info":{"title":"Secret","version":"1"},"paths":{"/x":{"get":{"responses":{"200":{"$ref":"https://evil.example.com/r.json"}}}}}}'],
  ["Log Parser", LogParserTool, "Log lines", "Parsed logs", "Parse", '{"level":"info","message":"secret"}'],
])("%s privacy", (_name, Tool, inputLabel, outputLabel, action, sample) => {
  it("processes input without any network request", async () => {
    const user = userEvent.setup();
    render(<Tool />);
    await user.click(screen.getByRole("textbox", { name: inputLabel }));
    await user.paste(sample);
    await user.click(screen.getByRole("button", { name: action }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: outputLabel })).not.toHaveValue(""));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expectNoNetwork();
  });
});
