# 0041 — Monitoring and deployment (Phase 45)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26). Hosts, domain
and account owners remain open (NC-16).

1. **Sentry only gets an allow-list:** error, stack, release, environment, request id. No address, body,
   header, user or breadcrumb; email addresses and long numbers in messages are blanked. Off without a
   DSN. The browser loads it only when a first error happens. Packages: `@sentry/node`,
   `@sentry/browser`; the Next.js bundle was not used, since it wraps the build and records requests.
2. **Contradicting settings stop the start:** `APP_ENV` staging or production without
   `NODE_ENV=production`, production without https, a deployed website without its address or secret.
3. **Content-Security-Policy with a nonce per request.** Styles stay open (`unsafe-inline`), because
   React and Framer Motion write them into elements. HSTS only on deployed copies.
4. **Provider-neutral:** a container image for the API, deploy hooks for both hosts, one manual workflow:
   migrate, deploy, smoke test. Production waits for a reviewer. Nothing deploys by itself.
5. **Migrations use `DIRECT_DATABASE_URL`** when it is set.
