# Phase 28 — Moderation & Achievements — Backend: completion report

```text
Phase:  28 — Moderation & Achievements — Backend
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0028**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Shared review workflow | `backend/src/submissions`, migration `0012_moderation_achievements` |
| Achievements with private proof | `backend/src/content/achievements` |
| Notices | `backend/src/notifications/in-app` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/achievements.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `submissions`. Endpoints are documented in Swagger.

## Frontend

- None in this phase.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `submissions` | pass |
| Browser `achievements` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- Not applicable: no user interface in this phase.

## Requirement Verification

- SUB-01..05/07, ACH-01..04 → tests for every step, feedback rules, scope and private proof.

## Issues Found

- The “type” filter of ACH-03 is left out: `schema.md` has no such field.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: Not applicable

## Next Phase

- Phase 29, executed under the same request.
