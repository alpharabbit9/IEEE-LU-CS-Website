# Phase 41 — Home Page Completion & Dashboard Overview: completion report

```text
Phase:  41 — Home Page Completion & Dashboard Overview
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0038**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Ten sections that can be switched off | `backend/src/settings/home`, `dashboard/settings/home` |
| Home in its final order | `frontend/src/app/(public)/page.tsx` |
| Upcoming events widget; four widgets on the Overview | `features/events/components/admin/upcoming-events.tsx` |
| Dashboard entry in the Profile menu | `features/auth/components/profile-menu.tsx` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/home-sections.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `home-sections`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/`, `/dashboard`, `/dashboard/settings/home`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `home-sections` | pass |
| Browser `home-sections` | pass |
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
- Routes: `/`, `/dashboard`, `/dashboard/settings/home`.
- Checklist:
  1. Home from top to bottom: rhythm, order, no empty section.
  2. Switch three sections off, save, look at Home, switch them on again.
  3. The Overview on a phone.

## Requirement Verification

- ADM-07 → browser test switches all ten off and on.
- ADM-02 → browser test finds the four widgets.
- HOME-14 → component tests with an empty chapter.

## Issues Found

- Fixed: no page linked to the dashboard. Found while writing the admin guide.
- Fixed: the Overview was 315 px too wide on phones. Found by the accessibility sweep.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 42, executed under the same request.
