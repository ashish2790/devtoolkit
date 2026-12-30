import type { ComponentType } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import HttpStatusTool from "@/features/tools/api/http-status-tool";
import GradleTool from "@/features/tools/java/gradle-tool";
import MavenTool from "@/features/tools/java/maven-tool";
import CronTool from "@/features/tools/spring/cron-tool";
import SpringConfigTool from "@/features/tools/spring/spring-config-tool";
import { expectNoAxeViolations } from "../axe";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

async function loadExample(id: string) {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), id);
  return user;
}

describe("Spring Properties YAML Converter", () => {
  it("converts the properties example and swaps back", async () => {
    render(<SpringConfigTool />);
    const user = await loadExample("properties");
    expect(value("application.yml")).toContain("server:\n  port: 8080\n  servlet:\n    context-path: /api");

    await user.click(screen.getByRole("button", { name: "Swap" }));
    expect(value("application.properties")).toContain("server.port=8080");
    expect(value("application.properties")).toContain("feature.new-checkout=on");
  });
});

describe("Cron Expression Builder", () => {
  it("explains a preset and the next run times", async () => {
    render(<CronTool />);
    await loadExample("weekdays-0930");
    expect(value("Explanation and next runs")).toContain("Meaning: At 09:30, on Monday through Friday.");
    expect(value("Explanation and next runs")).toMatch(/Next 5 runs/);
  });

  it("switches format for Unix presets", async () => {
    render(<CronTool />);
    await loadExample("unix-nightly");
    expect(screen.getByRole("combobox", { name: "Format" })).toHaveValue("unix");
    expect(value("Explanation and next runs")).toContain("Meaning: At 02:15.");
  });
});

describe("Maven and Gradle dependency builders", () => {
  it("builds a Maven snippet from Gradle lines", async () => {
    render(<MavenTool />);
    await loadExample("gradle");
    expect(value("Maven pom.xml snippet")).toContain("<artifactId>spring-boot-devtools</artifactId>");
  });

  it("builds Gradle lines from Maven XML and re-renders for Groovy", async () => {
    render(<GradleTool />);
    const user = await loadExample("maven-xml");
    expect(value("Gradle dependencies")).toContain('annotationProcessor("org.projectlombok:lombok")');
    await user.selectOptions(screen.getByRole("combobox", { name: "DSL" }), "groovy");
    expect(value("Gradle dependencies")).toContain("annotationProcessor 'org.projectlombok:lombok'");
  });
});

describe("HTTP Status Code Explorer", () => {
  it("searches and filters status codes", async () => {
    const user = userEvent.setup();
    const { container } = render(<HttpStatusTool />);
    await user.type(screen.getByRole("searchbox", { name: "Search status codes" }), "429");
    expect(screen.getByRole("heading", { name: "Too Many Requests" })).toBeInTheDocument();
    expect(screen.getByText("1 status code")).toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox", { name: "Search status codes" }));
    await user.click(screen.getByRole("button", { name: "5xx Server error" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    await expectNoAxeViolations(container);
  });

  it("explains when nothing matches", async () => {
    const user = userEvent.setup();
    render(<HttpStatusTool />);
    await user.type(screen.getByRole("searchbox", { name: "Search status codes" }), "zzzz");
    expect(screen.getByText("No status codes match")).toBeInTheDocument();
  });
});

describe.each<[string, ComponentType, string, string, string, string]>([
  ["Spring config", SpringConfigTool, "application.properties", "application.yml", "Convert", "app.secret=value"],
  ["Cron", CronTool, "Cron expression", "Explanation and next runs", "Explain", "0 0 9 * * *"],
  ["Maven", MavenTool, "Dependencies", "Maven pom.xml snippet", "Build", "com.example:secret-lib:1.0.0"],
  ["Gradle", GradleTool, "Dependencies", "Gradle dependencies", "Build", "com.example:secret-lib:1.0.0"],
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
