import type { Plugin } from "prettier";
import type { ToolResult } from "@/components/tool-shell/types";

export type JavaFormatOptions = { tabWidth: "2" | "4"; printWidth: "80" | "100" | "120" };

type Formatter = { format: (source: string, options: Record<string, unknown>) => Promise<string>; plugin: Plugin };

let loading: Promise<Formatter> | null = null;

/**
 * Loads Prettier and the Java plugin on first use only. The plugin parses with tree-sitter
 * compiled to WebAssembly, so nothing is sent to a server.
 */
function loadFormatter(): Promise<Formatter> {
  loading ??= Promise.all([import("prettier/standalone"), import("prettier-plugin-java")]).then(
    ([prettier, java]) => {
      const mod = java as unknown as { default?: Plugin };
      return {
        format: prettier.format as unknown as Formatter["format"],
        plugin: (mod.default ?? (java as unknown as Plugin)) as Plugin,
      };
    },
  );
  loading.catch(() => {
    loading = null; // allow a retry after a network failure
  });
  return loading;
}

const PARSE_ERROR =
  "This could not be parsed as Java. Check for missing braces, parentheses or semicolons, and paste a complete file (a class, interface, enum or record).";
const LOAD_ERROR = "The Java formatter could not be loaded. Check your connection and reload the page.";

export async function formatJava(input: string, { tabWidth, printWidth }: JavaFormatOptions): Promise<ToolResult> {
  let formatter: Formatter;
  try {
    formatter = await loadFormatter();
  } catch {
    return { ok: false, error: LOAD_ERROR };
  }

  try {
    const formatted = await formatter.format(input, {
      parser: "java",
      plugins: [formatter.plugin],
      tabWidth: Number(tabWidth),
      printWidth: Number(printWidth),
    });
    const output = formatted.trimEnd();
    const lines = output.split("\n").length;
    return { ok: true, output, message: `Formatted ${lines.toLocaleString("en-US")} ${lines === 1 ? "line" : "lines"}.` };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (/wasm|WebAssembly|fetch|NetworkError|Failed to load/i.test(message)) return { ok: false, error: LOAD_ERROR };
    return { ok: false, error: PARSE_ERROR };
  }
}
