# DevToolkit — Technology Stack and Engineering Standards

**Status:** Approved baseline for Kiro implementation  
**Product:** DevToolkit — developer productivity and utilities platform

## 1. Purpose

This document is the source of truth for the technology stack and engineering conventions. Kiro must follow it when creating or modifying code. Do not silently replace a selected technology. Propose an Architecture Decision Record (ADR) before making a material stack change.

## 2. Approved technology stack

| Area | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js App Router | SEO-friendly application and tool pages |
| Language | TypeScript, strict mode | Type-safe frontend |
| UI | React | Component architecture |
| Styling | Tailwind CSS | Responsive styling and design tokens |
| Components | shadcn/ui + Radix UI | Accessible reusable UI |
| Icons | Lucide | Consistent iconography |
| Code editor | Monaco Editor, lazy-loaded | Code and structured-text editing |
| Client state | Zustand, only where needed | Shared UI state |
| Forms | React Hook Form + Zod | Form state and validation |
| Backend | Java 21 LTS + Spring Boot 3.x | Accounts, billing and premium services |
| Backend security | Spring Security | Authentication and authorization |
| API documentation | SpringDoc OpenAPI | OpenAPI documentation |
| Database | PostgreSQL | Durable application data |
| Migrations | Flyway | Versioned database schema |
| Cache/rate limits | Redis, when justified | Distributed limits and caching |
| Payments | Razorpay + Stripe, subject to eligibility | India and international checkout |
| Frontend tests | Vitest + React Testing Library | Unit and component tests |
| Backend tests | JUnit 5 + Testcontainers | Unit and integration tests |
| E2E tests | Playwright | Critical user journeys |
| CI | GitHub Actions | Build and quality gates |
| Cloud | AWS | Production infrastructure |
| CDN | CloudFront | Static asset delivery |
| Object storage | S3, only if needed | Exports or uploaded assets |
| Monitoring | CloudWatch initially | Logs, metrics and alerts |

Use supported stable releases, pin dependencies and commit lockfiles. Select a supported Spring Boot 3.x release compatible with Java 21. Review dependency licenses and security advisories.

## 3. Architecture principles

1. Start with a **modular monolith**, not microservices.
2. Run free utilities in the browser whenever practical.
3. Use the backend for identity, entitlements, billing, saved collections and controlled premium operations.
4. Generate tool pages from a typed registry and reusable page template.
5. Lazy-load tool implementations and heavy editor libraries.
6. Keep SEO content in server-rendered or statically generated HTML.
7. Add Redis, queues and object storage only when justified by measured needs.
8. Separate UI, business logic and infrastructure concerns.

## 4. Frontend standards

### Routing and SEO

Use Next.js App Router. Required route patterns:

```text
/
 /tools/[slug]
 /pricing
 /login
 /register
 /dashboard
 /account
 /legal/privacy
 /legal/terms
```

Every published tool route must have a unique title, meta description, canonical URL, meaningful H1, useful server-rendered or statically generated content, examples, instructions, FAQs and related-tool links. Include published routes in the sitemap. Avoid thin pages that only swap keywords.

### Design system

Use Tailwind CSS and shadcn/ui with shared design tokens. The UI must provide:
- Premium, modern, material-inspired styling.
- Consistent typography, spacing, borders and elevation.
- Light and dark themes.
- Responsive desktop, tablet and mobile layouts.
- Accessible contrast and visible keyboard focus.
- Empty, loading, success and error states.
- No intrusive ads or popups inside tool workspaces.

### Editors

Use Monaco only where a full code editor is useful. Lazy-load it and set sensible input limits. Use lighter controls for simple tools. Never execute user-pasted Java, SQL, shell scripts or arbitrary code on the server.

### Central tool registry

Each tool entry must define:
- Unique `id` and `slug`.
- Name, category, description and search keywords.
- Access tier: `free`, `premium` or `freemium`.
- Execution mode: `browser` or `server`.
- SEO metadata and related tools.
- Lazy-loaded implementation component.

Search, navigation, categories and sitemap generation should derive from this registry. Test that IDs and slugs are unique.

## 5. Browser-first processing

Expected browser-local tools include JSON formatting, minification, validation and comparison; XML formatting; Base64 and URL encoding; UUID generation; text diff; regex testing; timestamp conversion; SQL formatting and snippet generation; YAML/JSON conversion; and JWT decoding without signature verification.

Expected flow:

```text
User input
   |
Client-side validation
   |
Browser utility module
   |
Result shown in UI
   |
Copy / download / reset
```

Do not send browser-local input to the backend or analytics. Display a browser-processing privacy note only when the tool genuinely stays local.

## 6. Backend standards

Use a Spring Boot modular monolith with packages grouped by business capability:

```text
com.devtoolkit
  auth/
  user/
  subscription/
  payment/
  entitlement/
  apiworkbench/
  collection/
  webhook/
  admin/
  audit/
  common/
```

Backend responsibilities:
- Registration, login and account lifecycle.
- Server-side authorization and premium entitlements.
- Checkout session creation and payment webhook processing.
- Subscription lifecycle and billing state.
- Premium API workbench with outbound-request safeguards.
- Saved API collections and user preferences where required.
- Admin-managed tool metadata and feature flags.
- Rate limiting, audit events and health endpoints.

Use DTOs rather than exposing persistence entities. Validate inputs, version APIs under `/api/v1`, paginate list endpoints and return consistent errors with trace IDs. Never return stack traces or internal exception details to clients.

## 7. Database and caching

### PostgreSQL

Use PostgreSQL for users, plans, subscriptions, entitlements, usage accounting, saved collections, tool metadata and audit metadata. Use Flyway migrations, add indexes based on query patterns and enforce ownership checks in backend services.

Do not store free-tool input or output by default.

### Redis

Redis is optional initially. Introduce it when distributed rate limiting, shared quotas, caching or coordination require it. Do not use Redis as the primary durable database.

## 8. Payments and entitlements

- Create checkout sessions on the backend.
- Keep provider secret keys exclusively on the backend.
- Verify webhook signatures and make webhook processing idempotent.
- Treat verified provider events, not browser redirects, as the source of truth.
- Enforce premium access on every protected backend endpoint.
- Support cancellation, renewal, failed payment, refund and grace-period states.
- Clearly display prices, currency, taxes and renewal terms.
- Do not store card details.

## 9. Security and secret management

### Mandatory secret rules

Anything delivered to a browser is public. Minification and obfuscation do not protect secrets.

Never place secrets in frontend source, client bundles, `NEXT_PUBLIC_*` variables, HTML, static JSON, source maps, Git repositories, committed `.env` files, browser storage, analytics events or URLs.

Keep production secrets in AWS Secrets Manager or an equivalent managed secret store. Local development may use an ignored `.env` file. Commit only `.env.example` with dummy placeholders.

Backend-only secrets include database credentials, JWT/session signing keys, payment secret keys, encryption keys and third-party integration credentials.

### Authentication

- Use Spring Security.
- Prefer secure, HttpOnly, Secure and SameSite cookies for browser sessions where appropriate.
- Protect state-changing requests against CSRF when using cookie authentication.
- If JWT is used, keep signing keys server-side and validate issuer, audience and expiry.
- Do not store long-lived access tokens in localStorage.
- Enforce authorization server-side for all premium operations.

### API workbench SSRF protection

The API workbench must not become an unrestricted proxy. Implement and test:
- Blocking loopback, private, link-local, multicast, reserved and cloud metadata IP ranges.
- DNS resolution validation and DNS rebinding defenses.
- Revalidation of redirect destinations and a strict redirect limit.
- HTTP/HTTPS protocol allowlisting and sensible port restrictions.
- Connection and total timeouts.
- Response-size limits.
- Per-user and per-IP rate limits and quotas.
- No forwarding of platform credentials to user-selected hosts.
- Redaction of authorization headers and sensitive values from logs.

### General security

Use HTTPS, explicit CORS allowlists, Content Security Policy and secure headers. Sanitize untrusted content before rendering. Limit input size and nesting depth. Protect regex testing against ReDoS. Parameterize SQL queries. Scan dependencies and secrets in CI. Never execute arbitrary user code on the backend.

## 10. Advertising and affiliate integrations

Place ads outside input/output workspaces. Label advertising and sponsored content clearly. Disclose affiliate relationships near affiliate links. Do not disguise sponsored links as tool results. Respect applicable consent and privacy requirements. Never send user-entered tool content to advertising or analytics systems.

## 11. Testing standards

### Frontend
- Vitest for utility and component unit tests.
- React Testing Library for interaction tests.
- Playwright for end-to-end workflows.
- Accessibility checks for keyboard navigation, labels, focus and contrast.
- Registry tests for unique slugs and complete metadata.

### Backend
- JUnit 5 for unit tests.
- Testcontainers for PostgreSQL integration tests.
- Authentication, authorization and entitlement tests.
- Payment webhook signature and idempotency tests.
- SSRF, redirect, DNS, timeout and response-size security tests.
- Tests confirming logs do not expose secrets or payloads.

### Required end-to-end journeys
1. Anonymous user discovers and uses a browser-only tool.
2. Browser-only input is not sent over the network.
3. Invalid input displays a useful error.
4. User finds tools through search and category filters.
5. User registers and signs in.
6. A verified payment webhook activates an entitlement.
7. A free user is denied premium endpoints.
8. A premium user can use an allowed feature within quota.
9. Core journeys work on mobile.

## 12. Deployment and operations

Recommended initial AWS setup:
- Next.js hosted on an SSR-capable platform or AWS compute service.
- CloudFront for CDN and static asset delivery.
- Spring Boot on managed container or application hosting.
- Managed PostgreSQL.
- AWS Secrets Manager for production secrets.
- S3 only when object storage is required.
- CloudWatch for logs, metrics and alarms.

Do not assume a server-rendered Next.js application can be deployed as a purely static site without changing its rendering features.

CI/CD pipeline:
1. Install dependencies from lockfiles.
2. Lint and type-check frontend.
3. Run frontend tests.
4. Run backend tests and migration checks.
5. Run dependency and secret scans.
6. Build artifacts.
7. Deploy to staging.
8. Run smoke and E2E tests.
9. Require production approval.
10. Deploy with rollback support.

Maintain database backups and document restore and rollback procedures.

## 13. Suggested repository structure

```text
devtoolkit/
  frontend/
    app/
    components/
    features/
    lib/
    public/
    tests/
  backend/
    src/
      main/
      test/
    pom.xml
  docs/
    README.md
    TECH_STACK.md
    architecture/
  .github/
    workflows/
  .gitignore
  README.md
  .env.example
```

Keep frontend and backend independently buildable and testable. Never put backend secrets in frontend environment configuration.

## 14. Kiro implementation rules

Before each task:
1. Read this file and the relevant product specification.
2. Inspect the existing repository and preserve working code.
3. Identify affected modules and security implications.
4. Implement only the requested task.
5. Add or update tests.
6. Run relevant lint, type-check, unit and integration tests.
7. Report files changed, commands run, results, limitations and deviations.

Kiro must not:
- Replace the approved stack without proposing an ADR.
- Expose secrets or credentials in frontend code.
- Send browser-only tool inputs to the backend.
- Implement an unrestricted API proxy.
- Create unnecessary microservices or infrastructure.
- Mark a task complete when tests fail.
- Fabricate successful test results.

## 15. Initial delivery priorities

1. Repository foundation and CI.
2. Design system and responsive application shell.
3. Central tool registry and one-page directory.
4. First 15 browser-based utilities.
5. Java, Spring Boot, SQL and microservices utilities.
6. SEO landing-page generation and sitemap.
7. Authentication and entitlement foundation.
8. Premium JSON comparison and secured API workbench.
9. Payments and subscriptions.
10. Advertising, affiliate placements, production hardening and deployment.

**Final engineering principle:** optimize for a fast, secure and useful developer experience first. Add infrastructure only when a real product requirement or measured load justifies it.
