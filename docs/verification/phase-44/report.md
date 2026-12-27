# Phase 44 — Accessibility & Performance Sweep: completion report

```text
Phase:  44 — Accessibility & Performance Sweep
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0043**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Every page checked in both themes | `frontend/e2e/accessibility.spec.ts` |
| Scroll reveals no longer force extra layouts | `components/shared/reveal.tsx` |
| Query plans at realistic size | [query-plans.md](query-plans.md) |

## Files Changed

- The paths above, with their tests, `frontend/e2e/accessibility.spec.ts`, the ADR, seeds and trackers.

## Backend

- No change.

## Frontend

- Routes: `every page`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Browser `accessibility` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |
| Lighthouse, Home | 92, median of 7; LCP 1.2 s |
| Lighthouse /gallery | 96; LCP 1.2 s |
| Lighthouse /events | 98 and 99; LCP 1.3 s |
| Lighthouse /members | 93; LCP 1.2 s |
| Lighthouse /posts | 99; LCP 1.1 s |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `every page`.
- Checklist:
  1. With a screen reader (NVDA or VoiceOver): Home, register for an event, join, open a gallery photo, one dashboard form.
  2. With the keyboard alone: the same.

## Requirement Verification

- NFR-02 → axe, headings and width on about 55 pages, light on a desktop and dark on a phone.
- NFR-03 → Lighthouse with a slowed phone, see Tests.
- Lists at scale → [query-plans.md](query-plans.md): no index needed.

## Issues Found

- Fixed: the Overview was 315 px too wide on phones.
- Fixed: the first picture on /events waited for scripts, and Home drew 72 line animations at once.
- Speed was measured before the Next.js upgrade; one calm run after it scored 94 on Home. See [lighthouse.md](lighthouse.md).
- Counting the registrations of one event reads the whole table: 6 ms at 6,000 rows. To watch, see query-plans.md.
- The screen-reader check needs a person.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 45, executed under the same request.
