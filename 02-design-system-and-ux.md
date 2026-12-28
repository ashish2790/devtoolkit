# 02 — Design System and User Experience

## 1. Visual direction
Create a modern, premium, material-inspired developer workspace. Use strong visual hierarchy, generous spacing, subtle elevation, rounded cards, tasteful gradients and restrained accent colors. Avoid a cluttered admin-dashboard appearance.

## 2. Main page layout
1. Top navigation: logo, tool search, categories, pricing, docs, theme toggle and account.
2. Hero: concise value proposition, large command-style search box and popular quick links.
3. Category rail/grid: JSON, API, Java, Spring Boot, SQL, Microservices, Encoding, Text, Security and Date/Time.
4. Featured tools: 6–8 cards with clear descriptions.
5. All tools: searchable/filterable directory visible on the same home page below the fold.
6. Premium banner: one tasteful feature callout, not a blocking popup.
7. Learning/SEO content: useful guides and FAQs.
8. Footer: product, legal, contact, status and affiliate disclosure.

## 3. Single-page access requirement
The home page must provide access to all tools through:
- Global search with keyboard shortcut (e.g. `/` or Ctrl+K).
- Category filters.
- Alphabetical/all-tools list.
- Recently used and favorites.
- Related-tool links on each tool page.

Do not force users to navigate nested menus to find a tool. Tool detail pages are still required for usability and SEO.

## 4. Tool page template
- Breadcrumbs and H1.
- Short description and “what this tool does”.
- Main workspace with input/output panels.
- Actions: run, format, validate, copy, download, clear, swap where relevant.
- Example input selector.
- Inline validation and actionable error messages.
- Privacy note: “Processing happens in your browser” only when technically true.
- Related tools.
- FAQ and explanatory content.
- Premium upsell only when the feature is relevant.

## 5. Interaction details
- Use loading states only for actual asynchronous work.
- Preserve input when switching tabs where appropriate.
- Confirm destructive reset if substantial content may be lost.
- Provide copy success feedback and clipboard fallback.
- Support keyboard-only operation and visible focus.
- Use semantic labels and accessible error announcements.
- Provide empty, invalid, success and failure states.

## 6. Responsive behavior
Desktop: two-column input/output workspace where useful.
Tablet: flexible two-column layout with collapsible side panels.
Mobile: stacked input/output, sticky primary action only if it does not obscure content.

## 7. Theme
Provide light and dark modes with accessible contrast. Persist only the theme preference. Do not persist sensitive tool inputs by default.

## 8. Advertising placement
Ads must not interrupt the workspace, cover controls or appear between input and output. Place a clearly labeled ad in the directory/content area or below the tool workspace. Premium users may receive an ad-free experience if the plan promises it.
