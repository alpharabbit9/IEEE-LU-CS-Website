# Phase 23 — Event Registration — Frontend & Integration: completion report

```text
Phase:  23 — Event Registration — Frontend & Integration
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0024**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Sign-up page built from the event’s settings | `app/(public)/events/[slug]/register` |
| Settings, sign-up list and export | `dashboard/events/[id]/registrations` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/event-registration.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `event-registrations`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/events/[slug]/register`, `/dashboard/events/[id]/registrations`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `event-registrations` | pass |
| Browser `event-registration` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/events/[slug]/register`, `/dashboard/events/[id]/registrations`.
- Checklist:
  1. The four states: coming soon, open, full, closed.
  2. Sign up twice with one address: a plain explanation.

## Requirement Verification

- EVT-11/13..17 → browser test: registering fills an event until it is full.

## Issues Found

- Fixed: the website’s proxy refused uploads above 1 MB.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 24, executed under the same request.
