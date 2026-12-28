# 04 — Security, Secrets and Privacy Requirements

## 1. Non-negotiable rules
- Never place API tokens, payment secrets, signing keys, database passwords or private credentials in frontend source, `VITE_*` variables, static JSON, HTML, source maps or client-side configuration.
- Anything shipped to a browser is public, even if minified or obfuscated.
- Keep secrets in server-side environment variables or a managed secret store.
- Never commit `.env`, private keys, credentials or production configuration.
- Provide `.env.example` containing placeholder names only.
- Do not store user-entered payloads by default.
- Do not log request bodies, cookies, authorization headers or API keys.

## 2. Authentication
- Use Spring Security.
- Prefer secure, HttpOnly, Secure, SameSite cookies for browser sessions where architecture permits; protect state-changing requests against CSRF.
- If JWT is used, keep signing keys server-side, validate issuer/audience/expiry and rotate keys.
- Do not store long-lived access tokens in localStorage.
- Enforce authorization on every premium endpoint on the server.

## 3. API testing SSRF protection
The API workbench can be abused as an open proxy. Implement:
- HTTPS by default; allow HTTP only when explicitly justified.
- Block loopback, private, link-local, multicast, reserved and cloud metadata IP ranges.
- Resolve DNS and validate every resolved address; defend against DNS rebinding.
- Revalidate redirects and cap redirect count.
- Block dangerous schemes and non-HTTP protocols.
- Restrict ports, response size, connection time and total timeout.
- Apply per-user and per-IP rate limits.
- Do not allow access to internal networks or cloud metadata services.
- Never forward platform credentials to user-selected hosts.
- Do not store authorization values unless encrypted and explicitly opted in.

## 4. Input handling
- Treat all pasted data as untrusted.
- Avoid rendering raw HTML; sanitize any supported HTML preview.
- Limit input size and nesting depth.
- Protect against ReDoS in regex testing; use worker/time limits or a safe engine.
- Do not execute pasted Java, SQL or shell commands.
- Parameterize all database queries.
- Validate file type, size and content when accepting uploads.

## 5. Payment security
- Create checkout sessions on backend.
- Verify webhook signatures.
- Make webhook handling idempotent.
- Do not grant paid access from client redirect parameters.
- Do not store card details.
- Keep payment credentials in secret manager.

## 6. Operational security
- HTTPS everywhere.
- CORS allowlist.
- CSP and secure headers.
- Dependency scanning and lockfiles.
- Rate limits and abuse monitoring.
- Audit admin actions without sensitive payloads.
- Backups and restore tests.
- Responsible disclosure contact.

## 7. Privacy
Publish a clear privacy policy describing analytics, cookies, account data, payment provider processing, retention and deletion. Obtain consent where legally required. Avoid sending tool inputs to analytics. Do not claim browser-only processing for a tool that sends data to the backend.
