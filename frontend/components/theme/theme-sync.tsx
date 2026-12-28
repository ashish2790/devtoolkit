"use client";

import { useLayoutEffect } from "react";
import { applyTheme, resolveTheme } from "@/lib/theme";

/**
 * In development, React Strict Mode remounts <html> and resets data-theme to the JSX
 * default. Re-apply the resolved theme before paint. No-op in production.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(resolveTheme());
  }, []);
  return null;
}
