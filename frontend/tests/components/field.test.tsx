import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { expectNoAxeViolations } from "../axe";

describe("Field", () => {
  it("associates the label and description with the control", () => {
    render(
      <Field label="Name" description="Shown on your account.">
        {(p) => <Input {...p} />}
      </Field>,
    );
    const input = screen.getByLabelText("Name");
    expect(input).toHaveAccessibleDescription("Shown on your account.");
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("marks the control invalid and announces the error", async () => {
    const { container } = render(
      <Field label="JSON input" description="Paste JSON." error="Unexpected token at line 2">
        {(p) => <Textarea {...p} />}
      </Field>,
    );
    const textarea = screen.getByLabelText("JSON input");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAccessibleDescription("Paste JSON. Unexpected token at line 2");
    expect(screen.getByRole("alert")).toHaveTextContent("Unexpected token at line 2");
    await expectNoAxeViolations(container);
  });

  it("keeps the required marker out of the accessible name", () => {
    render(
      <Field label="Email" required>
        {(p) => <Input type="email" {...p} />}
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toBeRequired();
  });
});
