# Phase 07 — Audit Log Viewer: completion report

```text
Phase: 07 — Audit Log Viewer
Status: In progress — implementation and automated verification complete (2026-11-30); signed-in
        browser journey, human visual review and user acceptance pending.
```

## Implemented

- `GET /api/v1/admin/audit-logs` behind the new `audit.read` permission (Executive Admin, Super
  Admin). Filters: actor (name or email), action, entity type, date range. Offset pagination with
  a total, ordered `created_at DESC, id DESC`.
- Each entry names the actor (member, `System: …` or `Unknown account`) and the person it was
  about. It also lists the changed fields, with private fields redacted. Raw payloads, entity ids,
  auth ids, IP and user agent are never returned (ADR 0009).
- `/dashboard/audit` ("Activity log" in the sidebar) has a filterable table. Each entry's sentence
  opens a right-hand details panel that shows "What changed" in plain words.
- The Overview's first widget is "Recent activity" (latest 5, with a link to the full log), shown
  to holders of `audit.read`. Other admins keep the existing empty state.

## Files changed

Backend
- New: `src/audit/viewer/{audit-logs.module,audit-logs.controller,audit-logs.service,audit-changes}.ts`,
  `src/audit/viewer/audit-changes.spec.ts`, `src/audit/viewer/dto/{list-audit-logs.query,audit-log.dto}.ts`,
  `src/members/member-lookup.service.ts`, `test/audit-logs.e2e-spec.ts`.
- Changed: `prisma/seed.ts` (`audit.read`), `src/access-control/permission-codes.ts` (+ spec),
  `src/members/members.module.ts` (exports `MemberLookupService`), `src/app.module.ts`.

Frontend
- New: `src/features/audit/{types,permissions,labels}.ts`, `labels.test.ts`,
  `hooks/use-audit-logs.ts`,
  `components/{audit-log-view,audit-filters,audit-table,audit-entry-panel,recent-activity}.tsx`,
  `components/audit-log-view.test.tsx`, `src/app/dashboard/audit/page.tsx` (+ test),
  `e2e/audit.spec.ts`.
- Changed: `src/features/dashboard/nav.ts` (+ test), `src/app/dashboard/page.tsx` (+ test),
  `src/components/ui/sheet.tsx` (new `right` side).

Docs: `docs/decisions/0009-phase-07-audit-log-viewer.md`, this report, `plan.md` tracker,
`DevelopmentStatus.md`.

## Backend

- `AuditLogsModule` sits apart from `AuditModule` to avoid a module cycle: members → audit already
  exists, and the viewer needs member names. Module graph stays acyclic (ADR 0009 §2).
- Rows are consumed exactly as Phases 03–06 wrote them. How other modules write audit rows was not
  touched (Must not touch).
- Swagger documents the route with its 400/401/403 responses.
- Dev database: seed applied twice (idempotent: 2 permissions). No migration: the schema is
  unchanged, and the three indexes in schema.md §29 already exist.

## Frontend

- Server-side 403 on `/dashboard/audit` without `audit.read`. The API check is the real one.
- Plain language throughout (ADM-01): sentences such as "Gave Tara Target the Executive Admin
  role", field labels, role and section codes turned into words, "changed (hidden for privacy)" for
  redacted fields. No JSON is shown anywhere.
- States: skeleton loading, a plain-language error, an empty state and a filtered empty state, and
  an inline message for a reversed date range (no request is sent).

## Integration

- Through the dev servers: `/dashboard/audit` signed out → 307 to `/login?next=%2Fdashboard%2Faudit`.
  The proxy without a session → 401. The backend without a token → 401 `UNAUTHENTICATED`.
- Real dev data, read through the built service: 6 `ROLE_ASSIGN` entries come back with actor and
  subject names and the role change. The full first page (100 entries) contains no email address and
  no IEEE ID.
- Role and permission checks end to end: covered by the integration suite (Member/Department
  Admin 403; Executive Admin/Super Admin 200). The signed-in browser journey is pending (see Tests).

## Tests

- Backend unit: `audit-changes.spec.ts` (redaction, ids, meta keys, formatting) and
  `permission-codes.spec.ts` (`audit.read` roles). 23 tests.
- Backend integration: `audit-logs.e2e-spec.ts`, 19/19. Covers 401; 403 for a Member and a Department
  Admin; 200 for an Executive Admin and a Super Admin; a role assignment made through the Phase 06
  endpoint appears with names and the readable change and no ids or email; system actor and `via`;
  redaction of email, phone, student ID, IP and user agent; unknown actor; filters by action, entity
  type, actor and date range; seven invalid queries return 400 `VALIDATION_ERROR`; stable pagination
  across tied timestamps.
- Backend gate: lint, typecheck, build and `prisma validate` pass. Full regression: 30 suites,
  273 tests. In the full run, one Phase 06 test (`admin-accounts` pagination) failed on a database
  connection drop (a "Database ping failed" warning was logged at the same moment). Re-run alone,
  that suite passed 38/38. This is the known remote-Neon flakiness, not a regression.
- Frontend: lint, typecheck and production build pass. Jest: 26 suites, 391 tests (3 new suites:
  labels, view and widget, page guard; nav and Overview tests extended). The view test covers
  keyboard opening and Escape closing of the panel, and checks the panel contains no JSON.
- Playwright: after the user approved installing Chromium (headless shell v1243) on 2026-11-30,
  the full suite was run against the dev servers with `E2E_*` sign-in variables blanked:
  47 tests, **34 passed, 13 skipped, 0 failed**. That includes both signed-out audit tests. The 13
  skipped tests need signed-in dev accounts (`E2E_ADMIN_*` = Executive or Super Admin,
  `E2E_MEMBER_*` = MEMBER-only), including the audit page and Overview widget journeys with axe.
  Claude does not sign in through Supabase with real credentials, so the user runs them.
- Migration-from-empty not rerun: no schema or migration change. Lighthouse not applicable
  (dashboard only).

## Human visual review

- State: **Pending user review**.
- Routes: `http://localhost:3000/dashboard/audit` and `http://localhost:3000/dashboard`, signed
  in as a Super Admin.
- Checklist:
  1. The table is filled by Phase 03–06 entries (role assignments, roster import, member records);
     newest first; "Who" shows names, never ids.
  2. Each filter works: Who (type a name), What happened, Records, From/To. "Clear filters" resets
     them. A reversed range shows the red message.
  3. The empty state ("No activity matches these filters.") appears for a filter with no results.
  4. Selecting a sentence opens the right-hand panel: When / Who / About / Record / How, then
     "What changed" in words. Escape closes it and focus returns to the sentence.
  5. Mobile width: filters stack, the table scrolls sideways, and the panel covers the screen
     with a working close button.
  6. Overview shows "Recent activity" (5 items, "View all activity" link). A Department Admin
     would still see the empty state (needs such an account).
  7. Tokens and contrast match design.md, and the focus ring is visible on the sentence buttons
     and filter controls.

## Requirement verification

- **ADM-06** (audit viewable by Executive Admin and above) → seed `audit.read → EXECUTIVE_ADMIN,
  SUPER_ADMIN`; e2e 403/200 cases; page `forbidden()` test.
- **ADM-01** (no raw JSON or jargon) → backend returns computed changes only. `labels.ts` turns
  them into sentences and labels. The view test asserts no `{`, and the table shows no
  `EXECUTIVE_ADMIN` code.
- **ADM-02** (Overview shows recent activity) → `RecentActivity` widget plus its tests and the
  Overview test.
- **ROLE-03** (who/what/when/before-after readable) → actor, subject, time and per-field
  before → after; the acceptance test uses a real Phase 06 role assignment.
- Architecture §44, §73: append-only kept (read-only route, no edit or delete); understandable
  activity history. Schema §23/§29: columns and indexes used as defined; no change.

## Issues found

1. *(Fixed, own code)* The identifier rule ran before the privacy rule, so `studentId`/`ieeeId`
   changes were silently dropped instead of shown as redacted. Nothing leaked, but the change was
   invisible.
2. *(Fixed, own test)* The test expected 201 from the Phase 06 role route, which answers 200.
3. *(Fixed, own test)* The redaction test assumed key order; PostgreSQL JSONB reorders keys.
4. *(Environment, resolved)* Playwright Chromium 1243 was missing; installed with the user's OK, and
   the browser tests now run.
5. *(Pre-existing, reported)* Remote Neon connection drops still make full backend runs flaky.
6. *(Data note)* Dev audit rows from before the 2026-11-30 Supabase project switch name the old
   auth user ids. Their subjects show no name, because those ids no longer link to a member. The
   relink was recorded as `System: first Super Admin setup`.

## Issues fixed

Items 1–3 above, each verified by re-running the affected suites.

## Acceptance criteria

- A role assignment made in Phase 06 appears with a readable summary → PASS (integration test,
  plus real dev entries).
- No private data appears in the diff → PASS (redaction tests, plus a check of the real dev
  output).
- Implementation gate: **PASS** (signed-in Playwright journey pending the user's dev
  credentials, as above).
- Human visual review: **Pending user review**.

## Next phase

- Phase 08 — not executed.
