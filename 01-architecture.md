# 01 — Solution Architecture

## 1. High-level architecture

```mermaid
flowchart TB
  U[Developer] --> FE[React + TypeScript Web App]
  FE --> REG[Tool Registry / Router]
  REG --> LOCAL[Browser Tool Engines]
  FE --> API[Spring Boot API]
  API --> AUTH[Authentication & Entitlements]
  API --> PAY[Payment Provider]
  API --> DB[(PostgreSQL)]
  API --> CACHE[(Redis - optional)]
  API --> EXT[Allowlisted External Integrations]
  FE --> OBS[Privacy-safe Analytics]
```

## 2. Architecture principles
- Frontend is a presentation layer and local execution environment for safe utilities.
- Backend owns identity, authorization, subscription status, billing webhooks, rate limits and privileged integrations.
- Tool metadata is centralized in a registry.
- Each tool is an isolated module implementing a shared interface.
- Do not create a backend endpoint merely to transform text that can safely be transformed locally.
- No secret is embedded in the frontend bundle or returned to the browser.

## 3. Frontend structure

```text
src/
  app/
    routes/
    providers/
  components/
    layout/
    navigation/
    tool-shell/
    inputs/
    outputs/
    ads/
    premium/
  features/
    tools/
      registry/
      json/
      encoding/
      java/
      spring/
      sql/
      api/
      microservices/
  services/
    api-client/
    auth/
    billing/
    analytics/
  styles/
  tests/
```

Suggested tool contract:
```ts
export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  category: ToolCategory;
  description: string;
  keywords: string[];
  access: "free" | "premium" | "freemium";
  execution: "browser" | "server";
  component: React.LazyExoticComponent<React.ComponentType>;
}
```

Use an explicit registry with unique IDs/slugs. Validate registry entries in automated tests.

## 4. Backend structure

```text
com.devtoolkit
  auth/
  users/
  subscriptions/
  payments/
  entitlements/
  apiTesting/
  jsonCompare/
  rateLimit/
  admin/
  audit/
  common/
```

Keep modules separated by business capability. Do not introduce microservices prematurely; begin with a modular monolith.

## 5. Data flow
### Browser-local utility
Input -> client validation -> local transformation -> output -> copy/download. No network request containing user input.

### Premium operation
Browser -> authenticated HTTPS request -> backend authorization -> validation and rate limiting -> controlled operation -> response. Do not log request bodies, authorization headers or secrets.

### Payment
Browser requests checkout session -> backend creates provider session using server-side secret -> provider checkout -> signed webhook -> backend verifies event -> entitlement update. Never trust a client-side success redirect as proof of payment.

## 6. Scalability
- Lazy-load tool bundles.
- Cache static content at CDN.
- Use stateless backend instances.
- Add Redis only when distributed rate limits or caching are required.
- Use asynchronous jobs only for operations that genuinely need them.
- Set explicit quotas for premium API operations.
