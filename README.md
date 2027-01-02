# DevToolkit — Kiro Build Pack

## Purpose
Build a polished, SEO-first developer productivity platform with 30–50 utilities, a unified tool directory, Java/Spring Boot/SQL/microservices workflows, premium API tooling, subscriptions, affiliate placements and carefully placed advertising.

## Product principles
1. **One-page tool discovery:** the home page exposes search, categories, popular tools and the complete tool directory without forcing users through multiple navigation layers.
2. **Fast browser-first tools:** free utilities process data locally whenever practical.
3. **Secure by design:** secrets never ship to the browser. Sensitive operations run server-side through authenticated APIs.
4. **SEO at tool level:** each tool has a stable, indexable landing page with useful explanatory content and canonical metadata.
5. **Monetize without harming usability:** free tools remain genuinely useful; premium features add workflow depth, limits, history and team capabilities.
6. **Accessible and responsive:** keyboard-friendly, mobile-first and readable in light and dark themes.

## Suggested implementation stack
- Frontend: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router.
- SEO rendering: use an SSR-capable framework such as Next.js if search-engine indexing of dynamic tool pages is a launch-critical requirement. If retaining Vite, implement prerendering/static generation for every tool route and verify rendered HTML.
- Backend: Java 21, Spring Boot 3, Spring Security.
- Database: PostgreSQL.
- Cache/rate limiting: Redis when needed.
- Payments: Razorpay for India and Stripe for international markets, subject to business eligibility.
- Tests: JUnit 5, Testcontainers, Vitest, React Testing Library, Playwright.
- Deployment: AWS or another managed cloud; keep infrastructure minimal for browser-only tools.

## Kiro workflow
Read the files in this order:
1. `00-product-requirements.md`
2. `01-architecture.md`
3. `02-design-system-and-ux.md`
4. `03-tool-catalog.md`
5. `04-security-and-privacy.md`
6. `05-seo-and-content.md`
7. `06-monetization.md`
8. `07-backend-api-and-data-model.md`
9. `08-testing-and-quality.md`
10. `09-deployment-and-operations.md`
11. `10-task-wise-implementation-plan.md`
12. `11-acceptance-criteria.md`

Ask Kiro to implement one task at a time. Do not ask it to generate the entire product in one pass. Require tests and a concise completion report after each task.

## Initial release scope
- 30 useful tools, expandable to 50.
- Unified home page and category navigation.
- Tool detail/SEO pages.
- Browser-local processing for free tools.
- Backend foundation for accounts and premium features.
- Premium features can be feature-flagged until payment and legal setup are complete.

## Local setup
Prerequisites: Node.js 24.15+ (required by Vitest 5), JDK 21, Git. The approved stack is in `TECH_STACK.md`.

Frontend (Next.js, http://localhost:3000):
```bash
cd frontend
npm install
npm run dev        # also: npm run lint, npm run typecheck, npm test, npm run build
                   # component gallery (dev only): http://localhost:3000/design-system
```

Backend (Spring Boot 3.5, http://localhost:8080):
```bash
cd backend
./mvnw test                # Windows: mvnw.cmd test. Uses embedded PostgreSQL, no Docker needed.
./mvnw spring-boot:test-run # local run with a persistent embedded database in backend/.dev-data
./mvnw spring-boot:run      # needs DB_URL, DB_USERNAME and DB_PASSWORD for a real PostgreSQL
# health check: GET /actuator/health. See docs/adr/0001-embedded-postgres.md.
```

Configuration: copy `.env.example` (backend) and `frontend/.env.example` to `.env` files, which git ignores. Only `NEXT_PUBLIC_*` values reach the browser, so never put secrets there.

CI: `.github/workflows/ci.yml` runs frontend lint, typecheck, tests and build, backend `mvnw verify`, and a gitleaks secret scan.

## Definition of done
A feature is not complete until its acceptance criteria, tests, responsive states, accessibility checks, error states and security requirements are satisfied.
