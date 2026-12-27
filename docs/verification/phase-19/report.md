# Phase 19 — Members — Public Directory, Profile & /me: completion report

```text
Phase:  19 — Members — Public Directory, Profile & /me
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0020**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Directory and profile | `app/(public)/members` |
| My profile with privacy switches | `app/me` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/members.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `members`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/members`, `/members/[slug]`, `/me`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `members` | pass |
| Browser `members` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/members`, `/members/[slug]`, `/me`.
- Checklist:
  1. Filters change the address and can be shared.
  2. Hide your email in My profile: it leaves the public page at once.

## Requirement Verification

- MEM-01..06/14/19/20 → browser tests.
- PRIV-04/05 → browser test reads the network payload after hiding the email.

## Issues Found

- All ACTIVE members are listed publicly, including the 36 from the roster. Please confirm before launch.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 20, executed under the same request.
