export type ToolFaq = { question: string; answer: string };

export type ToolContent = {
  /** Page title before the " | DevToolkit" suffix. 48 characters or fewer keeps the full title under 60. */
  seoTitle: string;
  /** What the tool does and when to use it. Two short paragraphs at most. */
  about: string[];
  /** Numbered steps a first-time visitor follows. */
  steps: string[];
  /** A worked example. Only set for tools whose output is deterministic; tests run the real tool against it. */
  example?: { input: string; output: string; note?: string };
  troubleshooting: { problem: string; fix: string }[];
  /** Tool-specific processing detail shown next to the generic "runs in your browser" statement. */
  privacy?: string;
  faqs: ToolFaq[];
};
