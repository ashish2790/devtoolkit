import * as React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HomeExplorer } from "@/features/tools/components/home-explorer";
import { RECENT_KEY } from "@/features/tools/preferences";
import { TOOLS, toolHref } from "@/features/tools/registry";
import { expectNoAxeViolations } from "../axe";

const push = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, onClick, ...rest }: React.ComponentProps<"a"> & { href: string }) => (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        e.preventDefault(); // jsdom cannot navigate
      }}
      {...rest}
    >
      {children}
    </a>
  ),
}));

function renderHome() {
  return render(<HomeExplorer hero={<h1>Developer tools</h1>} />);
}

const allTools = () => within(screen.getByRole("region", { name: "All tools" }));

describe("HomeExplorer", () => {
  it("lists every registered tool in the all-tools directory", () => {
    renderHome();
    for (const tool of TOOLS) {
      expect(allTools().getByRole("link", { name: tool.name })).toHaveAttribute("href", toolHref(tool));
    }
    expect(screen.getByText(`${TOOLS.length} tools`)).toBeInTheDocument();
  });

  it("filters the directory as the user types", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.type(screen.getByRole("searchbox", { name: "Search tools" }), "beautify");

    expect(allTools().getByRole("link", { name: "JSON Formatter" })).toBeInTheDocument();
    expect(allTools().queryByRole("link", { name: "Base64 Encoder / Decoder" })).not.toBeInTheDocument();
    // Discovery sections give way to results while searching.
    expect(screen.queryByRole("region", { name: "Featured tools" })).not.toBeInTheDocument();
  });

  it("filters by category chip", async () => {
    const user = userEvent.setup();
    renderHome();
    const chips = within(screen.getByRole("group", { name: "Filter by category" }));
    await user.click(chips.getByRole("button", { name: "Encoding" }));

    expect(chips.getByRole("button", { name: "Encoding" })).toHaveAttribute("aria-pressed", "true");
    expect(allTools().getAllByRole("link").map((a) => a.textContent)).toEqual([
      "Base64 Encoder / Decoder",
      "URL Encoder / Decoder",
    ]);
  });

  it("opens a category from the category grid and moves focus to the results", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole("button", { name: /^Security \(2 tools\)/ }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "All tools" })).toHaveFocus());
    expect(allTools().getAllByRole("link")).toHaveLength(2);
  });

  it("shows an empty state that can clear the filters", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.type(screen.getByRole("searchbox", { name: "Search tools" }), "zzzz");

    expect(screen.getByText("No tools match your search")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "clear filters" }));
    expect(allTools().getAllByRole("link")).toHaveLength(TOOLS.length);
  });

  it("opens the top result on Enter and records it as recent", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.type(screen.getByRole("searchbox", { name: "Search tools" }), "base64{Enter}");

    expect(push).toHaveBeenCalledWith("/tools/base64-encoder-decoder");
    expect(JSON.parse(localStorage.getItem(RECENT_KEY)!)).toEqual(["base64"]);
  });

  it("adds favorites without an account", async () => {
    const user = userEvent.setup();
    renderHome();
    expect(screen.queryByRole("region", { name: "Your favorites" })).not.toBeInTheDocument();

    const [star] = screen.getAllByRole("button", { name: "Favorite JSON Formatter" });
    await user.click(star);

    const favorites = await screen.findByRole("region", { name: "Your favorites" });
    expect(within(favorites).getByRole("link", { name: "JSON Formatter" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Favorite JSON Formatter" })[0]).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows recently used tools after a tool is opened", async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(allTools().getByRole("link", { name: "Regex Tester" }));

    const recent = await screen.findByRole("region", { name: "Recently used" });
    expect(within(recent).getByRole("link", { name: "Regex Tester" })).toBeInTheDocument();
  });

  it("has no detectable accessibility violations", async () => {
    const { container } = renderHome();
    await expectNoAxeViolations(container);
  });
});
