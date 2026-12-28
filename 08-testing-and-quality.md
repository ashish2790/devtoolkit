# 08 — Testing and Quality Gates

## 1. Frontend tests
- Unit test each transformation and validation function.
- Component tests for input, output, copy, reset and errors.
- Registry tests for unique slugs and complete metadata.
- Accessibility checks for labels, focus, keyboard and contrast.
- Browser tests for major workflows and responsive breakpoints.

## 2. Backend tests
- Unit tests for authorization and entitlement decisions.
- Integration tests for repositories and database migrations.
- Payment webhook signature and idempotency tests.
- Rate-limit tests.
- API request SSRF and timeout security tests.
- Ensure secrets and payloads are redacted from logs.

## 3. End-to-end scenarios
1. Anonymous user opens home page and finds JSON Formatter.
2. User formats valid JSON locally; network inspection confirms payload is not sent.
3. Invalid JSON produces a useful error.
4. User navigates to a tool using search and keyboard.
5. User registers, signs in and sees account state.
6. User starts checkout and entitlement is activated only after verified webhook.
7. Free user is denied premium endpoint access.
8. Premium user can use permitted quota.
9. Mobile user can complete the same core workflow.

## 4. Performance
- Lazy-load tool code.
- Avoid loading all tool libraries on initial page.
- Compress assets and use caching.
- Measure LCP, INP and CLS.
- Test large inputs and memory behavior.
- Set practical limits and show errors instead of freezing the page.

## 5. Release gate
No release if there are critical/high security issues, broken primary journeys, missing privacy disclosure, failed migrations, exposed secrets or unverified payment entitlement logic.
