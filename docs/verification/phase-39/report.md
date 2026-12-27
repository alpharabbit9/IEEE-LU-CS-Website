# Phase 39 — History Timeline: completion report

```text
Phase:  39 — History Timeline
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0036**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Entries with links to live records | `backend/src/archive/history`, migration `0018_history` |
| Link lookups in the owning modules | `*-refs.service.ts` of projects, achievements, publications, sessions |
| `/history` timeline | `features/history/components/public` |
| Dashboard manager | `dashboard/history` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/history.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `history`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/history`, `/dashboard/history`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `history` | pass |
| Browser `history` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/history`, `/dashboard/history`.
- Checklist:
  1. Several years, a year with only a committee, and the orange line that fills as you scroll.
  2. Each link opens the right record.
  3. Phone width, and once with JavaScript switched off.
  4. Add an entry with a picture and a linked event; remove and restore it.

## Requirement Verification

- HIS-01/02 → years in order; empty years are left out.
- HIS-03 → tests: an archived event and a hidden achievement lose their link.
- HIS-04 → scope and audit tests; browser test adds, links, removes, restores.
- HIS-05 → browser tests with JavaScript disabled and by keyboard.

## Issues Found

- Fixed: on phones the timeline was wider than the screen. Found by the browser test.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 40, executed under the same request.
