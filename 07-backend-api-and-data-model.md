# 07 — Backend API and Data Model

## 1. Backend scope
Spring Boot modular monolith for accounts, entitlements, billing, premium API tools, saved collections, admin metadata and rate limiting. Browser-only utilities should not call the backend for transformations.

## 2. Suggested REST endpoints
```text
GET    /api/v1/public/plans
GET    /api/v1/public/tools
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/me
GET    /api/v1/me/entitlements
POST   /api/v1/billing/checkout-session
POST   /api/v1/billing/webhooks/{provider}
GET    /api/v1/subscription
POST   /api/v1/subscription/cancel
POST   /api/v1/premium/api-requests
GET    /api/v1/collections
POST   /api/v1/collections
PUT    /api/v1/collections/{id}
DELETE /api/v1/collections/{id}
GET    /api/v1/admin/tools
PUT    /api/v1/admin/tools/{id}
```

## 3. Data model
### User
- id (UUID)
- email (unique)
- password_hash
- status
- created_at
- updated_at

### Plan
- id
- code
- display_name
- billing_interval
- price/currency
- active

### Subscription
- id
- user_id
- plan_id
- provider
- provider_subscription_id
- status
- current_period_start/end
- cancel_at_period_end

### Entitlement
- id
- user_id
- feature_code
- quota
- period
- valid_from/to

### ToolMetadata
- id
- slug (unique)
- name
- category
- description
- access_tier
- execution_mode
- published

### ApiCollection
- id
- user_id
- name
- encrypted_configuration_reference
- created_at
- updated_at

Do not store raw API secrets in plaintext. Prefer not to store them at all in the first release. If required, use envelope encryption backed by managed key management, strict access control and explicit user consent.

## 4. API conventions
- Version endpoints.
- Use DTOs; never expose persistence entities.
- Validate input with Bean Validation.
- Return consistent error envelopes with trace IDs.
- Use pagination for lists.
- Enforce ownership checks.
- Apply idempotency to checkout creation and webhook processing.
- Rate-limit expensive endpoints.
- Never return stack traces or internal exception messages to clients.

## 5. API workbench safeguards
Create a dedicated outbound request service with SSRF controls from `04-security-and-privacy.md`. Do not implement a generic unrestricted proxy. Add tests for private IPs, redirects, DNS changes, metadata endpoints, oversized responses and timeouts.
