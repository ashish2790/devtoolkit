# 09 — Deployment and Operations

## 1. Environments
- Local development.
- Shared staging.
- Production.

Use separate credentials, databases and payment environments. Never reuse production secrets in local or staging.

## 2. Configuration
- Frontend: only public configuration such as API base URL and public analytics ID.
- Backend: database credentials, JWT/session secrets, payment keys and encryption keys through managed secrets.
- Commit `.env.example` with dummy placeholders only.
- Add secret scanning to CI.

## 3. CI/CD
1. Install dependencies from lockfiles.
2. Lint and type-check frontend.
3. Run frontend unit tests.
4. Run backend unit and integration tests.
5. Run dependency and secret scans.
6. Build artifacts.
7. Deploy to staging.
8. Run smoke and E2E tests.
9. Require approval before production.
10. Run backward-compatible database migrations.

## 4. Observability
- Structured logs with request/trace IDs.
- Metrics for latency, errors, quotas and billing events.
- Alerts for payment webhook failures, elevated 5xx, rate-limit abuse and database health.
- Redact secrets and user payloads.
- Provide a status page or service health page when operationally justified.

## 5. Backup and recovery
- Automated database backups.
- Defined retention and recovery objectives.
- Periodic restore drills.
- Document rollback and incident response.

## 6. Cost control
- Serve browser tools as static assets through CDN.
- Keep the backend small initially.
- Avoid storing tool inputs.
- Use managed PostgreSQL with right-sized capacity.
- Add Redis only when measured needs justify it.
- Set quotas and budgets for outbound API calls.
