# Phase 40 — Statistics & Impact Numbers: completion report

```text
Phase:  40 — Statistics & Impact Numbers
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0037**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Counts, memory cache, change signal | `backend/src/statistics` |
| Numbers with count-up on Home and About | `features/statistics` |
| Which numbers, labels, order | `dashboard/settings/statistics` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/statistics.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `statistics`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/`, `/about`, `/dashboard/settings/statistics`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `statistics` | pass |
| Browser `statistics` | pass |
| Browser `home` | pass |
| Browser `about` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |
| Lighthouse, Home | 92, median of 7; LCP 1.2 s |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/`, `/about`, `/dashboard/settings/statistics`.
- Checklist:
  1. The numbers count up when you scroll to them; with reduced motion they simply stand there.
  2. Hide one, rename one, change the order: Home follows.
  3. The row on a phone.

## Requirement Verification

- HOME-04, ABT-04 → both pages read the same source; nothing is typed in.
- HOME-13 → test watches the database driver: five visits, zero queries.
- ADM-07 → 403 for everybody but a Super Admin.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 41, executed under the same request.
