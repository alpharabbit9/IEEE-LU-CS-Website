# Phase 29 — Moderation & Achievements — Frontend & Integration: completion report

```text
Phase:  29 — Moderation & Achievements — Frontend & Integration
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0029**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Achievements page and Home strip | `features/achievements` |
| My submissions; review queue; bell | `features/{submissions,notifications}` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/achievements.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `submissions`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/achievements`, `/me/submissions`, `/dashboard/submissions`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `submissions` | pass |
| Browser `achievements` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/achievements`, `/me/submissions`, `/dashboard/submissions`.
- Checklist:
  1. Submit with a proof file, return it with a note, send it again, approve.
  2. The bell shows the result.

## Requirement Verification

- SUB-03/06, MEM-08, HOME-09 → browser test from draft through a return to the website.

## Issues Found

- Fixed: the bell made the header 4 px too wide on phones when signed in.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 30, executed under the same request.
