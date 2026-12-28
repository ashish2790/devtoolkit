"use client";

import { useCallback, useSyncExternalStore } from "react";
import { applyTheme, getAppliedTheme, type Theme } from "@/lib/theme";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

const getServerTheme = (): Theme => "light";

/** The <html data-theme> attribute is the source of truth; this hook mirrors it. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getAppliedTheme, getServerTheme);

  const setTheme = useCallback((next: Theme) => applyTheme(next, { persist: true }), []);
  const toggleTheme = useCallback(
    () => applyTheme(getAppliedTheme() === "dark" ? "light" : "dark", { persist: true }),
    [],
  );

  return { theme, setTheme, toggleTheme };
}
