import type { ComponentType } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import JavaFormatterTool from "@/features/tools/java/java-formatter-tool";
import LombokTool from "@/features/tools/java/lombok-tool";
import PojoJsonTool from "@/features/tools/java/pojo-json-tool";
import StackTraceTool from "@/features/tools/java/stacktrace-tool";

// The real formatter loads ~1 MB of WebAssembly; it has its own Node test (java-format.test.ts).
vi.mock("@/features/tools/java/java-format", () => ({
  formatJava: vi.fn(async (input: string) => ({ ok: true, output: `formatted ${input.length} chars`, message: "Formatted." })),
}));

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

async function loadExample(id: string) {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), id);
  return user;
}

describe("Java Code Formatter", () => {
  it("formats asynchronously through the lazy-loaded formatter", async () => {
    render(<JavaFormatterTool />);
    await loadExample("service");
    await waitFor(() => expect(value("Formatted Java")).toMatch(/^formatted \d+ chars$/));
  });
});

describe("Java POJO to JSON", () => {
  it("generates JSON from the example classes", async () => {
    render(<PojoJsonTool />);
    await loadExample("order");
    const json = JSON.parse(value("Example JSON"));
    expect(json.status).toBe("OPEN");
    expect(json.lines).toEqual([{ sku: "string", quantity: 0 }]);
  });
});

describe("Lombok Annotation Generator", () => {
  it("generates a Lombok class and shows the annotation reference", async () => {
    render(<LombokTool />);
    await loadExample("dto");
    expect(value("Lombok class")).toContain("@Data\n@Builder\npublic class OrderDto {");
    expect(screen.getByRole("rowheader", { name: "@SuperBuilder" })).toBeInTheDocument();
  });
});

describe("Java Stack Trace Analyzer", () => {
  it("finds where to look and re-runs when the package changes", async () => {
    render(<StackTraceTool />);
    const user = await loadExample("npe");
    expect(value("Analysis")).toContain("Where to look\ncom.example.orders.OrderService.notifyCustomer(OrderService.java:58)");

    await user.type(screen.getByRole("textbox", { name: "Your package" }), "com.example.orders.OrderController");
    expect(value("Analysis")).toContain("Where to look\ncom.example.orders.OrderController.create(OrderController.java:24)");
  });
});

describe.each<[string, ComponentType, string, string, string, string]>([
  ["Java Code Formatter", JavaFormatterTool, "Java source", "Formatted Java", "Format", 'class Secret { String key = "abc"; }'],
  ["Java POJO to JSON", PojoJsonTool, "Java classes or records", "Example JSON", "Generate", "class Secret { String key; }"],
  ["Lombok Annotation Generator", LombokTool, "Java class", "Lombok class", "Generate", "class Secret { private String key; }"],
  [
    "Java Stack Trace Analyzer",
    StackTraceTool,
    "Stack trace",
    "Analysis",
    "Analyze",
    "java.lang.IllegalStateException: secret\n\tat com.x.A.b(A.java:1)",
  ],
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
