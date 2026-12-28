# 10 — Kiro Task-wise Implementation Plan

## How to execute
Give Kiro one task at a time. At the end of every task require: changed files, design decisions, tests run, test results, known limitations and next task. Do not proceed if acceptance criteria fail.

## Task 0 — Repository inspection and foundation
**Prompt:** Read all specification files. Inspect the existing repository before changing anything. Report current stack, structure, risks and a proposed implementation sequence. Do not overwrite existing work without explaining the impact.

**Deliverables:** repository assessment, implementation checklist, agreed stack and ADR for major choices.

## Task 1 — Project bootstrap
Create frontend and Spring Boot backend skeletons, formatting/linting, lockfiles, environment examples, health endpoint and README setup instructions.

**Acceptance:** both apps start locally; no real secrets committed; CI baseline passes.

## Task 2 — Design system
Implement typography, color tokens, spacing, elevation, cards, buttons, inputs, tabs, dialogs, toast, skeleton and light/dark themes.

**Acceptance:** responsive components, keyboard focus, accessible contrast and consistent states.

## Task 3 — Global shell and one-page directory
Build header, hero search, category navigation, featured tools, all-tools directory, favorites and recent tools. Add keyboard search shortcut and filters.

**Acceptance:** every registered tool is discoverable from the home page; search works by name, category and keyword.

## Task 4 — Tool registry and reusable tool shell
Create typed registry, lazy-loading, route generation, shared input/output panels, copy/download/reset, example selector and error handling.

**Acceptance:** registry uniqueness tests pass; adding a tool requires metadata plus implementation, not custom navigation code.

## Task 5 — First 15 general tools
Implement the Phase 1 tools from `03-tool-catalog.md`, processing locally where safe. Add unit tests and examples.

**Acceptance:** transformations are correct, invalid inputs are handled, and browser network inspection confirms input is not transmitted.

## Task 6 — Java and Spring tools
Implement Java/Spring utilities, stack trace analysis, properties/YAML conversion, Maven/Gradle snippets and cron builder.

**Acceptance:** examples are accurate, output is clearly labeled, no pasted code is executed.

## Task 7 — SQL and microservices tools
Implement SQL formatting and snippet generation, cURL builder, HTTP header/status tools, OpenAPI viewer, log parser and correlation ID generator.

**Acceptance:** SQL is treated as text; no query is executed against a database; parser input limits are enforced.

## Task 8 — SEO tool landing pages
Implement unique page metadata, prerender/SSR strategy, canonical links, sitemap, robots, breadcrumbs, structured data where appropriate, FAQs and related tools.

**Acceptance:** inspect rendered HTML for every tool route; no thin duplicate pages; sitemap contains published tool routes.

## Task 9 — Backend identity and entitlements
Implement registration/login/session, user profile, plans and server-side entitlements with migrations and tests.

**Acceptance:** protected endpoints enforce authorization server-side; no long-lived token is exposed in localStorage.

## Task 10 — Premium JSON compare and API workbench
Implement advanced JSON path comparison and controlled API request service. Add SSRF protections, rate limits, quotas, timeouts and response-size limits.

**Acceptance:** security test suite blocks private/internal destinations and redirect bypasses; no platform secret is forwarded.

## Task 11 — Billing and subscriptions
Integrate payment provider checkout, signed webhook verification, idempotency, subscription lifecycle and entitlement updates.

**Acceptance:** client redirect cannot grant access; verified webhook controls entitlement; cancellation and failed payment states are tested.

## Task 12 — Affiliate and ad placements
Add labeled ad slots and affiliate cards with disclosures and admin-managed links. Keep placements outside tool workspaces.

**Acceptance:** no ad overlaps controls; affiliate links are disclosed; consent requirements are respected.

## Task 13 — QA, accessibility and performance
Run complete unit, integration, E2E, security, accessibility and performance suites. Fix high-priority findings.

**Acceptance:** all release gates in `08-testing-and-quality.md` pass.

## Task 14 — Production deployment
Configure domains, TLS, CDN, backend hosting, managed database, secrets, monitoring, backups and rollback.

**Acceptance:** staging smoke tests pass; production secrets are managed securely; recovery steps are documented.

## Suggested Kiro prompt for every task
“Implement Task N only, following the DevToolkit specification files. First inspect relevant code and reuse existing patterns. Do not expose secrets or send browser-local tool inputs to the backend. Write tests, run them, fix failures, and report changed files, commands/results, security considerations and any deviations. Do not start the next task.”
