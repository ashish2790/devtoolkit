# Adding a tool

1. **Metadata:** add an entry to `frontend/features/tools/registry/tools.ts`. The home page, search, related tools and `/tools/<slug>` all derive from it. There is no navigation code to write.
2. **Logic:** put pure functions in `frontend/features/tools/<area>/<name>.ts`. They return a `ToolResult` (`{ ok: true, output, message? }` or `{ ok: false, error }`) and never throw for bad input.
3. **UI:** add a default-exported client component in the same folder. Code that can run for a long time on user input (like regexes) must run in a Web Worker with a timeout; see `features/tools/text/regex-runner.ts`. For one-input, one-output tools, use `TextTransformTool` (`components/tool-shell/`). It provides examples, Run (Ctrl+Enter), Copy, Download, Reset with confirmation, input size limits, error announcements and loading states. Tools with a different shape can compose `CopyButton`, `DownloadButton`, `Field` and `Textarea` directly.
4. **Register:** add `id: dynamic(() => import("./<area>/<name>-tool"))` to `features/tools/implementations.tsx`, and add the ID to `features/tools/implemented.ts`.
5. **Tests:** cover valid, invalid, edge and large input for the logic. Add a component test that loads an example and confirms no network request is made.

Rules:
- Process input locally. Never send it to `fetch`, analytics or storage.
- Never execute pasted code (Java, SQL, shell, JavaScript other than RegExp).
- Set `execution: "browser"` only when that is true. The page's privacy note depends on it.
- Pages for tools without an implementation are rendered with `noindex`.

Routing: `proxy.ts` returns a real 404 for unknown slugs and 301-redirects alternate casing to the lowercase slug.
