import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { THEME_STORAGE_KEY, themeInitScript } from "@/lib/theme";

const runInitScript = () => new Function(themeInitScript)();
const html = () => document.documentElement;

function mockSystemDark(matches: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) => ({ matches, media: query }) as MediaQueryList,
  );
}

describe("theme init script", () => {
  it("applies the stored preference", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    runInitScript();
    expect(html()).toHaveAttribute("data-theme", "dark");
  });

  it("falls back to the system preference when nothing is stored", () => {
    mockSystemDark(true);
    runInitScript();
    expect(html()).toHaveAttribute("data-theme", "dark");
  });

  it("ignores unexpected stored values", () => {
    mockSystemDark(false);
    localStorage.setItem(THEME_STORAGE_KEY, '"><script>');
    runInitScript();
    expect(html()).toHaveAttribute("data-theme", "light");
  });
});

describe("ThemeToggle", () => {
  it("toggles the theme, persists only the preference and reports pressed state", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    const toggle = screen.getByRole("button", { name: "Dark theme" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle);
    expect(html()).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "true"));

    await user.keyboard("{Enter}");
    expect(html()).toHaveAttribute("data-theme", "light");
    await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "false"));
    expect(Object.keys(localStorage)).toEqual([THEME_STORAGE_KEY]);
  });
});
