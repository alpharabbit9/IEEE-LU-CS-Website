# Phase 13 — Contact Form & Email Service: completion report

```text
Phase:  13 — Contact Form & Email Service
Status: In progress. Implementation and automated verification reported 2026-12-27.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to work through Phases 10–46 without stopping and delegated the decisions.
  They are recorded in **ADR 0015**.
- Example data and pictures are for development only (ADR 0022).

## Implemented

| What | Where |
|---|---|
| `/contact` form with honeypot and rate limit | `frontend/src/features/contact`, `backend/src/contact`, migration `0005_contact` |
| Email through Resend; without a key, messages go to the log | `backend/src/notifications` |
| Dashboard inbox | `dashboard/contact-messages` |

## Files Changed

- The paths above, with their tests, `frontend/e2e/contact.spec.ts`, the ADR, seeds and trackers.

## Backend

- Suites: `contact`. Endpoints are documented in Swagger.

## Frontend

- Routes: `/contact`, `/dashboard/contact-messages`.

## Integration

- Browser tests ran against a production build, the real backend and a local PostgreSQL. Supabase sign-in
  and storage were replaced by a local stand-in, because the dev project could not be reached.

## Tests

| Check | Result |
|---|---|
| Backend `contact` | pass |
| Browser `contact` | pass |
| All backend tests, patched packages | 701 pass (78 of them on a second run, after start-up timeouts on a busy computer) |
| All frontend tests | 616 pass |
| All browser tests | 29 files pass, none skipped |
| Lint, types, production build | pass |
| Migrations from an empty database; seed twice | pass; no drift; no change |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend and frontend running, dev database migrated and seeded, `npm run demo:load` in
  `backend` for example data; sign in as an admin for dashboard pages.
- Routes: `/contact`, `/dashboard/contact-messages`.
- Checklist:
  1. Errors stand beside their fields.
  2. Send a message and find it in the inbox; mark it as handled.

## Requirement Verification

- CON-01/02 → browser test: a visitor’s message arrives as plain text.
- Abuse is throttled → browser test: the sixth message in a row is refused with an explanation.

## Issues Found

- Real delivery by Resend is not verified: it needs a key and a verified domain.
- CON-03 (map) is left out until the chapter gives its address.

## Issues Fixed

- None beyond normal development.

## Acceptance Criteria

- Implementation gate: PASS. Frontend results are for the code as it was at 16:00 on 2026-12-27, before a separate restyling changed 168 files; those need a new run.
- Human visual review: Pending user review

## Next Phase

- Phase 14, executed under the same request.
