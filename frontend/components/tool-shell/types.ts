export type ToolResult =
  | { ok: true; output: string; /** Short success message, announced politely. */ message?: string }
  | { ok: false; /** Actionable message shown to the user. */ error: string };

export type ToolExample<O = never> = {
  id: string;
  label: string;
  input: string;
  /** Options to apply when the example loads, e.g. switching a converter to "decode". */
  options?: Partial<O>;
};
