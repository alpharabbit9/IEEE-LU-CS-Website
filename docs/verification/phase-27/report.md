# Phase 27 — Organization — Public Pages & Member Journey: completion report

```text
Phase:  27 — Organization — Public Pages & Member Journey
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0027**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Team, past committees, alumni | `app/(public)/{team,alumni}` |
| Journey, positions and participations on the profile; Home team row | `features/members`, `components/sections/team-preview.tsx` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/committee.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `organization`, `members`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/team`, `/team/[session]`, `/alumni`, `/members/[slug]`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `organization` | pass |
| Backend `members` | pass |
| Browser `committee` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/team`, `/team/[session]`, `/alumni`, `/members/[slug]`.
- Checklist:
  1. Rows by rank, portraits, hover.
  2. The journey: icons and words, line drawn along the entries.

## Requirement Verification

- MEM-01/02/04/07/10, HOME-06, ALU-03..05 → browser tests at both widths and the handover journey.
- IA-03 → an unknown session answers 404.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 28, executed under the same request.
