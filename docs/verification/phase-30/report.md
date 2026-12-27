# Phase 30 — Certificates — Backend: completion report

```text
Phase:  30 — Certificates — Backend
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0030**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| Issue one or many, revoke, verify, PDF with QR code | `backend/src/certificates`, migration `0013_certificates` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/certificates.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `certificates`. Endpoints are documented in Swagger.

## Frontend

- None in this phase.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `certificates` | pass |
| Browser `certificates` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- Not applicable: no user interface in this phase.

## Requirement Verification

- CER-01..04/06..10 → 13 scenarios: entropy, atomic and repeatable bulk, simultaneous issuing, same shape for unknown codes, 429, owner-only download, QR code read back from the PDF.

## Issues Found

- The wording has no signatures: the chapter has not named signatories (Q-07).

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: Not applicable

## Next Phase

- Phase 31, executed under the same request.
