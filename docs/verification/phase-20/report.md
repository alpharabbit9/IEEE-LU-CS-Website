# Phase 20 — Events — Backend Core: completion report

```text
Phase:  20 — Events — Backend Core
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0021**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Events, categories, speakers, publishing, derived status | `backend/src/events`, migration `0008_events_core` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/events.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `events`. Endpoints are documented in Swagger.

## Frontend

- None in this phase.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `events` | pass |
| Browser `events` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- Not applicable: no user interface in this phase.

## Requirement Verification

- EVT-01..10 → event tests with a controlled clock; status is never stored.

## Issues Found

- None open.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: Not applicable

## Next Phase

- Phase 21, executed under the same request.
