# Phase 12 — Sponsors & Collaborations — Frontend: completion report

```text
Phase:  12 — Sponsors & Collaborations — Frontend
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0014**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| `/sponsors` and `/collaborations`, current and past | `frontend/src/features/partners` |
| Dashboard tables, forms, logo upload, featured, order, archive | `dashboard/{sponsors,collaborations}` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/partners.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `partners`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/sponsors`, `/collaborations`, `/dashboard/sponsors`, `/dashboard/collaborations`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `partners` | pass |
| Browser `partners` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/sponsors`, `/collaborations`, `/dashboard/sponsors`, `/dashboard/collaborations`.
- Checklist:
  1. Logos are sharp, evenly sized, and nothing jumps while they load.
  2. Cards lift on hover; past partners are clearly separate.
  3. Add a partner with a logo, end it, remove it.

## Requirement Verification

- SPO-01..04 → browser test: a sponsor added with a logo appears, ends and leaves.
- Section scope → browser test: a Department Admin opens only their own section.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 13, executed under the same request.
