import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchCommand } from "@/features/tools/components/search-command";
import { RECENT_KEY } from "@/features/tools/preferences";
import { expectNoAxeViolations } from "../axe";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("SearchCommand", () => {
  it("opens with Ctrl+K and focuses the search input", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("{Control>}k{/Control}");

    await screen.findByRole("dialog", { name: "Search tools" });
    expect(screen.getByRole("combobox", { name: "Search tools" })).toHaveFocus();
  });

  it("opens with / when the user is not typing in a field", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("/");
    expect(await screen.findByRole("dialog", { name: "Search tools" })).toBeInTheDocument();
  });

  it("does not hijack / inside other text fields", async () => {
    const user = userEvent.setup();
    render(
      <>
        <input aria-label="Other field" />
        <SearchCommand />
      </>,
    );
    const field = screen.getByRole("textbox", { name: "Other field" });
    await user.type(field, "a/b");
    expect(field).toHaveValue("a/b");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves the active option with the arrow keys", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("/");
    const input = await screen.findByRole("combobox", { name: "Search tools" });
    await user.type(input, "json");

    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(options[1]).toHaveAttribute("aria-selected", "true");
    expect(input).toHaveAttribute("aria-activedescendant", options[1].id);
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(options[options.length - 1]).toHaveAttribute("aria-selected", "true");
  });

  it("opens the chosen tool with Enter, closes and records it as recent", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("/");
    await user.type(await screen.findByRole("combobox"), "jwt{Enter}");

    expect(push).toHaveBeenCalledWith("/tools/jwt-decoder");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(JSON.parse(localStorage.getItem(RECENT_KEY)!)).toEqual(["jwt-inspector"]);
  });

  it("explains when nothing matches", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("/");
    await user.type(await screen.findByRole("combobox"), "zzzz");
    expect(screen.getByText(/No tools match/)).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");
  });

  it("has no detectable accessibility violations when open", async () => {
    const user = userEvent.setup();
    render(<SearchCommand />);
    await user.keyboard("/");
    await expectNoAxeViolations(await screen.findByRole("dialog"));
  });
});
