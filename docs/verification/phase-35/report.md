# Phase 35 — Projects & Innovations: completion report

```text
Phase:  35 — Projects & Innovations
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0033**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Projects with teams and tech stack | `backend/src/content/projects`, migration `0015_projects` |
| `/innovations`; Home showcase; profile section | `features/projects`, `components/sections/project-showcase.tsx` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/projects.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `projects`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/innovations`, `/me/submissions`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `projects` | pass |
| Browser `projects` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/innovations`, `/me/submissions`.
- Checklist:
  1. Cards, pictures, hover; filters by category and technology.
  2. Add a project with two members and an outside person.

## Requirement Verification

- PROJ requirements, HOME-08, MEM-09 → projects tests and browser test.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 36, executed under the same request.
