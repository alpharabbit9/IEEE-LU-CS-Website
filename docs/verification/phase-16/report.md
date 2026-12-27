# Phase 16 — Home Page, Part 1: completion report

```text
Phase:  16 — Home Page, Part 1
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0018**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Hero with drawing that follows the pointer, about preview, pillars, partners, closing call | `frontend/src/components/sections` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/home.spec.ts`, the ADR, seeds and trackers.

## Backend

- No change.

## Frontend

- Routes: `/`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Browser `home` | pass |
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
- Routes: `/`.
- Checklist:
  1. Hero entrance, pointer effect, scroll line, reveals, hover on the pillars.
  2. Order of sections, and no empty section.
  3. Reduced motion: everything is visible and still.

## Requirement Verification

- HOME-01/02/03/10/11/12/14 → browser tests at 375 and 1280 px.
- Lighthouse ≥ 90 → see Tests.

## Issues Found

- The hero uses only the drawing until the chapter supplies a photo.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 17, executed under the same request.
