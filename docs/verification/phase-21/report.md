# Phase 21 — Events — Frontend Core: completion report

```text
Phase:  21 — Events — Frontend Core
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0023**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Event list with filters, event page, moving category strip | `app/(public)/events` |
| Dashboard list and editor; categories | `dashboard/events` |
| Home: recent events | `components/sections/recent-events.tsx` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/events.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `events`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/events`, `/events/[slug]`, `/dashboard/events`, `/dashboard/events/categories`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `events` | pass |
| Browser `events` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/events`, `/events/[slug]`, `/dashboard/events`, `/dashboard/events/categories`.
- Checklist:
  1. The strip moves, stops on hover and with its button, and stands still with reduced motion.
  2. Card pictures and status badges.
  3. Create, publish and archive an event.

## Requirement Verification

- EVT-01..10, HOME-05 → browser test: draft, published, archived; filters live in the address.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 22, executed under the same request.
