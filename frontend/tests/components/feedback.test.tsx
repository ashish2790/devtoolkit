import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster, toast } from "@/components/ui/sonner";
import { expectNoAxeViolations } from "../axe";

describe("Alert", () => {
  it("announces errors assertively", () => {
    render(<Alert variant="error" title="Invalid JSON">Unexpected token.</Alert>);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid JSON");
  });

  it("announces success and info politely", async () => {
    const { container } = render(
      <>
        <Alert variant="success" title="Formatted" />
        <Alert title="Empty">Paste input to start.</Alert>
      </>,
    );
    expect(screen.getAllByRole("status")).toHaveLength(2);
    await expectNoAxeViolations(container);
  });
});

describe("Skeleton", () => {
  it("is hidden from assistive technology", () => {
    const { container } = render(<Skeleton className="h-4" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Toaster", () => {
  it("shows toast messages", async () => {
    render(<Toaster />);
    act(() => {
      toast.success("Copied to clipboard");
    });
    expect(await screen.findByText("Copied to clipboard")).toBeInTheDocument();
  });
});
