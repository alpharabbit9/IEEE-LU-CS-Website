# Phase 14 — Join Applications — Backend: completion report

```text
Phase:  14 — Join Applications — Backend
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0016**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Apply, review, approve, reject with a note | `backend/src/applications`, migration `0006_applications` |
| Approval creates member and invitation, all or nothing | `applications`, `auth/provisioning` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/join.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `applications`. Endpoints are documented in Swagger.

## Frontend

- None in this phase.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `applications` | pass |
| Browser `join` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- Not applicable: no user interface in this phase.

## Requirement Verification

- APP-02..05 → 24 backend scenarios, including two admins approving at once and a failing invitation.

## Issues Found

- Fixed: two simultaneous invitations of one person could have deleted the account that won.

## Issues Fixed

- The items marked “Fixed” above.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: Not applicable

## Next Phase

- Phase 15, executed under the same request.
