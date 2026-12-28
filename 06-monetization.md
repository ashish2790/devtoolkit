# 06 — Monetization Strategy

## 1. Revenue streams
### Free tier with advertising
- Core browser-based utilities remain free.
- Use clearly labeled, non-intrusive ad placements.
- No ads over controls, inside editor panels or in a way that causes accidental clicks.
- Monitor task completion and bounce rate, not only impressions.

### Premium subscription
Possible plan structure (validate with real customer research before setting final prices):
- Free: core tools, reasonable local limits, ads.
- Pro: advanced JSON diff, API workspaces, saved collections, history, higher quotas and ad-free use.
- Team: shared collections, team seats, centralized workspace and administration.

### Affiliate revenue
Potential partners: developer hosting, cloud platforms, domains, monitoring, IDEs, API platforms, CI/CD and developer education. Use approved programs only, disclose affiliate relationships and avoid implying endorsement.

### Paid API / team capabilities
Offer paid API access only when there is a real backend service with documented quotas, authentication, abuse controls and support commitments.

## 2. Pricing implementation
- Store plans and entitlements server-side.
- Use provider checkout pages or tokenized payment flows.
- Webhooks are the source of truth for payment and subscription state.
- Support cancellation, renewal, failed payment, refund and grace-period states.
- Display currency and taxes clearly based on market and provider rules.
- Do not hardcode price IDs in the frontend; expose safe product metadata from backend.

## 3. Premium feature candidates
- API request workspaces and collections.
- Environment variables with encrypted-at-rest secrets.
- Advanced JSON comparison with path navigation and export.
- Saved history (explicit opt-in, configurable retention).
- Team sharing and collaboration.
- Higher API testing quotas.
- Webhook endpoint and mock API features.

## 4. Advertising and affiliate policy
- Label sponsored and affiliate links clearly.
- Do not disguise ads as tool results.
- Do not place affiliate recommendations inside technical output.
- Keep ad density low and test user experience.
- Respect consent and applicable privacy requirements.

## 5. Metrics
Track free-to-paid conversion, activation, paid feature use, churn, average revenue per user, affiliate conversion, ad revenue per session and user satisfaction. Do not collect the contents of developer inputs.
