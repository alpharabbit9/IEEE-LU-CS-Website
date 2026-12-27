# Phase 15 — Join Applications — Frontend & Integration: completion report

```text
Phase:  15 — Join Applications — Frontend & Integration
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0017**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| `/join` form | `frontend/src/features/applications` |
| Review queue with side panel; Overview widget | `dashboard/applications` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/join.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `applications`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/join`, `/dashboard/applications`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `applications` | pass |
| Browser `join` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/join`, `/dashboard/applications`.
- Checklist:
  1. The form on a phone.
  2. Open an application, approve one and reject one with a note.

## Requirement Verification

- APP-01..05 → browser test from application to signed-in member.

## Issues Found

- Fixed: the side panel was 32 px wide, in the activity log too.
- The real Supabase invitation email is not verified.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 16, executed under the same request.
