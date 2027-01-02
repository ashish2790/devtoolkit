# ADR 0001: Embedded PostgreSQL for tests and local development

**Status:** Accepted (Task 9)

## Context
`TECH_STACK.md` specifies PostgreSQL with JUnit 5 and Testcontainers. Testcontainers needs Docker.
The development laptop does not allow installing Docker Desktop or PostgreSQL.

## Decision
Use `io.zonky.test:embedded-postgres` (Apache-2.0) with PostgreSQL 17 binaries for backend tests and
local development. Maven downloads the binaries like any other dependency and runs them from the
user's temp folder. No installer and no administrator rights are needed.

- **Tests:** `@IntegrationTest` (`src/test/.../support`) starts one server per JVM; Flyway migrates it.
- **Local run:** `./mvnw spring-boot:test-run` starts the app with a persistent database in
  `backend/.dev-data/postgres` on port 54329.
- **Production:** managed PostgreSQL configured through `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`
  (Task 14). The dependency is test-scoped, so it is not in the application jar.

## Alternatives considered
- **Testcontainers:** closest to production, but needs Docker. Revisit if Docker becomes available;
  only `EmbeddedPostgresConfig` would change.
- **H2 in PostgreSQL mode:** no binaries at all, but its SQL differs (for example, functional unique
  indexes such as `lower(email)` and `TIMESTAMPTZ` behavior), so tests could pass while production fails.
- **Hosted PostgreSQL (Neon, Supabase):** real PostgreSQL, but needs an account and network access, and
  development data would live with a third party.

## Consequences
- Tests run against the same major version of PostgreSQL as production, with real migrations.
- The first build downloads the binaries (tens of MB) from Maven Central.
- Some antivirus tools block programs that run from temp folders. If the server does not start,
  that is the first thing to check.
- If the application is stopped abruptly, a stale `postmaster.pid` can stay in `.dev-data/postgres`.
  Delete it, or the whole folder, and start again.
