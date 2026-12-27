# Phase 32 — Certificates — Public Verification & Member Certificates: completion report

```text
Phase:  32 — Certificates — Public Verification & Member Certificates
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
| `/verify` and result page | `app/(public)/verify` |
| My certificates; profile section and journey entries | `app/me/certificates`, `features/members` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/certificates.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `certificates`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/verify`, `/verify/DEM00000000000000000000001`, `/me/certificates`.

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
- Routes: `/verify`, `/verify/DEM00000000000000000000001`, `/me/certificates`.
- Checklist:
  1. Valid, revoked and unknown results: calm, readable, no traffic-light colours.
  2. Download a PDF and check its looks.
  3. Scan the QR code on a printed page with a phone.

## Requirement Verification

- PRD Phase 4 gate → twenty issued certificates verify; the scanned code opens a valid page; the revoked one says so; too many tries get a message.
- PRIV-03 → the answer holds only the allowed public fields.

## Issues Found

- A scan with a real phone has not been done.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 33, executed under the same request.
