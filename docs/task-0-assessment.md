# Task 0 — Repository Assessment

Sources read: `README.md`, spec files `00` to `11`, and `TECH_STACK.md`. Where they conflict, `TECH_STACK.md` is the source of truth.

## Current state
- The folder holds the spec files, `TECH_STACK.md` and this document. There is no application code, no `package.json` and no `pom.xml`.
- A git repository was initialised (branch `master`, no commits, no `.gitignore` yet).
- Nothing exists to overwrite.

## Local toolchain
| Tool | Status |
|---|---|
| Node.js / npm | Found (version not verified; needs a Next.js-compatible LTS) |
| Git | Found |
| Java 21 / Maven | Not found |
| Docker | Not found |
| PostgreSQL client | Not found |

## Conflicts between spec files
| Topic | Older spec | `TECH_STACK.md` (wins) |
|---|---|---|
| Frontend | Vite, or Next.js if SEO is critical | Next.js App Router |
| Env prefix | `VITE_*` | `NEXT_PUBLIC_*` |
| Backend packages | `users`, `payments`, `apiTesting`, `jsonCompare`, `rateLimit` | `user`, `payment`, `apiworkbench`, `collection`, `webhook` |
| Hosting | Static or CDN-first | SSR-capable compute behind CloudFront |

## Risks
1. **No JDK 21.** The backend can't be built or tested locally. Use the Maven wrapper so a global Maven isn't needed.
2. **No Docker.** Testcontainers integration tests can't run locally. Use CI or install Docker Desktop.
3. **Hosting cost and complexity.** Next.js SSR needs compute on AWS, so the "static CDN only" cost assumption in `09-deployment-and-operations.md` no longer holds.
4. **Payment provider eligibility** (Razorpay and Stripe) is a business question. It blocks Task 11 only.
5. **Third-party licenses.** Formatters, YAML, SQL and Java parsing libraries need a license check before bundling.
6. **No commits or `.gitignore`.** Task 1 must add `.gitignore` before any `.env` file can exist.

## Proposed sequence
Follow Tasks 1 to 14 in `10-task-wise-implementation-plan.md` in order. Task 8 (SEO) is lower risk now, because Next.js provides server rendering from the start.

## Implementation checklist
- [x] Read all specs and `TECH_STACK.md`
- [x] `git init`
- [ ] Install JDK 21 (and Docker, if wanted)
- [ ] Task 1: bootstrap `frontend/`, `backend/`, `.github/workflows/`, `.gitignore`, `.env.example`
- [ ] Tasks 2 to 14, one at a time, each with tests and a report

## ADRs
| # | Decision | Status | Notes |
|---|---|---|---|
| 1 | Frontend: Next.js App Router, strict TypeScript | Accepted (`TECH_STACK.md`) | Overrides the Vite option in `README.md`. |
| 2 | Monorepo: `frontend/`, `backend/`, `docs/` | Accepted (`TECH_STACK.md` §13) | |
| 3 | Backend: Java 21, Spring Boot 3.x, Maven with wrapper, Flyway | Accepted | `pom.xml` is shown in `TECH_STACK.md` §13. |
| 4 | Auth: HttpOnly cookie sessions with CSRF protection | Proposed | Preferred by the specs. Needs confirmation. |
| 5 | Payments: Stripe first, behind a provider interface for Razorpay | Proposed | Needs confirmation of eligibility. |
| 6 | Redis | Deferred | Add only for a measured need. |
| 7 | Backend package names follow `TECH_STACK.md` | Proposed | |
