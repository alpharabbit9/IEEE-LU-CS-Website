# Phase 45 — Observability & Deployment: completion report

```text
Phase:  45 — Observability & Deployment
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0041**, **ADR 0043**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Error reports without personal data | `backend/src/common/monitoring`, `frontend/src/lib/monitoring`, `src/instrumentation*.ts` |
| Log lines with user id, error code, version | `backend/src/common/logging` |
| Settings that contradict each other stop the start | `env.validation.ts`, `lib/env.ts` |
| Security headers with a nonce | `lib/security-headers.ts`, `src/proxy.ts` |
| Container, deploy workflow, smoke test | `backend/Dockerfile`, `.github/workflows/deploy.yml`, `ops/smoke.mjs` |
| Patched packages | `package.json` and lock files of both apps |
| Guide | `docs/operations/deployment.md` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/seo.spec.ts`, the ADR, seeds and trackers.

## Backend

- No change.

## Frontend

- Routes: `an error page`, `staging, once it exists`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Browser `seo` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `an error page`, `staging, once it exists`.
- Checklist:
  1. Follow `docs/operations/deployment.md` for staging, then look at Home, login and dashboard there.

## Requirement Verification

- Redacted Sentry event → test sends a real event to a local stand-in and reads what arrives.
- Swagger off, CORS, headers → backend tests and `ops/smoke.mjs` against the local production build.

## Issues Found

- **Open, needs the chapter (NC-16):** no hosts or accounts exist, so nothing was deployed. Staging, a rollback rehearsal, email delivery and real Sentry projects remain to be done.
- The container image was not built: Docker was not running on this computer.
- The visitor's address behind the chosen host must be confirmed for rate limits.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 46, executed under the same request.
