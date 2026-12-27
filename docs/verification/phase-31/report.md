# Phase 31 — Certificates — Dashboard UI: completion report

```text
Phase:  31 — Certificates — Dashboard UI
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0031**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| List, detail, single issue, revoke | `features/certificates/components/admin` |
| Bulk issue in four steps | `dashboard/certificates/issue` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/certificates.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `certificates`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/dashboard/certificates`, `/dashboard/certificates/issue`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `certificates` | pass |
| Browser `certificates` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/dashboard/certificates`, `/dashboard/certificates/issue`.
- Checklist:
  1. Issue for a whole event: issued and skipped are both explained.
  2. Revoke one and read the dialog.
  3. Both pages on a phone.

## Requirement Verification

- CER-01/07/09 → browser test: twenty at once, one revoked.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 32, executed under the same request.
