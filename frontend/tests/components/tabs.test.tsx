import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { expectNoAxeViolations } from "../axe";

function Example() {
  return (
    <Tabs defaultValue="input">
      <TabsList aria-label="Workspace panels">
        <TabsTrigger value="input">Input</TabsTrigger>
        <TabsTrigger value="output">Output</TabsTrigger>
      </TabsList>
      <TabsContent value="input">Input panel</TabsContent>
      <TabsContent value="output">Output panel</TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("supports arrow-key navigation between tabs", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole("tab", { name: "Input" })).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    const output = screen.getByRole("tab", { name: "Output" });
    expect(output).toHaveFocus();
    expect(output).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Output panel");
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = render(<Example />);
    await expectNoAxeViolations(container);
  });
});
