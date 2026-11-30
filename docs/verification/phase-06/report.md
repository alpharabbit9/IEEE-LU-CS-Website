# Phase 06 — Admin Accounts & Role Assignment: completion report

```text
Phase:  06 — Admin Accounts & Role Assignment
Status: In progress. Implementation and automated verification reported 2026-11-27.
        Open: the real invitation email round trip and the restricted-admin browser journey (both
        need user setup, see "Open items"), human visual review and user acceptance.
Branch: phase/03-access-control-auth (Phases 04–06 uncommitted; nothing committed or pushed)
```

## Context

- The user started Phase 06 on 2026-11-27 and asked first whether `alpharabbit74@gmail.com` is a
  Super Admin. It is: the dev database shows that account (Rifat Ahmed) holding `MEMBER` and
  `SUPER_ADMIN` since Phase 05 (ADR 0007 §7), so nothing was changed. Phase 06 seeded
  `admin.manage → SUPER_ADMIN` into the dev database, so the account can now use the new page.
- Blocking question asked before implementation (how admins are made). The user's answer: an admin
  "can promote a normal member", every account shows its role, admins as admin and everyone else as
  Member. Recorded in **ADR 0008 §1**: the page lists every account; the Super Admin promotes
  members from it; the email invite is for people without an account. "One admin" is implemented as
  the Super Admin, because `prd.md` §3.4 gives admin accounts to the Super Admin column only.
- Phases 00–05 are still In progress and unaccepted.

## Implemented

| Requirement (plan.md Phase 06) | Where | Notes |
|---|---|---|
| `provisionAccount({email, fullName, roleCode, scopes})`: Supabase invite → one DB transaction → compensation | `backend/src/auth/provisioning/account-provisioning.service.ts`, `auth/supabase-admin.service.ts` (`inviteUser`) | Rule and email checks before any Supabase call. Invite with `redirectTo = <FRONTEND_ORIGIN>/auth/callback?next=/set-password`. One transaction: member via `createMember` (ACTIVE), initial `membership_status_history` row (changed_by = inviter), MEMBER + chosen admin role, sections, audit. On failure the invited auth user is deleted; if that fails too, the id is logged for manual removal. Supabase refusals map to plain errors (ADR 0008 §7). |
| `createMember` inside the caller's transaction | `backend/src/members/members.service.ts` | Optional `tx`; each slug attempt runs in a `SAVEPOINT` so a collision does not abort the transaction. Without `tx` behaviour is unchanged (one short transaction per attempt). Writes the initial status-history row when a person (not a system operation) creates the member. Optional `via` on the CREATE audit row. |
| Endpoints guarded by `admin.manage` | `backend/src/auth/admin-accounts/*`, `backend/src/access-control/content-domains.controller.ts` | `GET/POST /api/v1/admin/accounts`, `POST …/:memberId/roles`, `DELETE …/:memberId/roles/:roleCode`, `PUT …/:memberId/scopes`, `GET /api/v1/admin/content-domains`. All in Swagger with DTOs and error codes. |
| List with roles/scopes, search, filter, sort, pagination (ADM-03) | `backend/src/members/account-directory.service.ts`, `admin-accounts.service.ts` | Every live member with an account. Search name/email; filter ALL / ADMINS / MEMBERS / one role; sort newest/oldest/name A–Z/Z–A with `id` tiebreak; offset pagination with total, max 100. |
| Rules: Department Admin needs ≥ 1 section; sections only for that role; last Super Admin cannot be removed; Executive Admin cannot manage admins | `access-control/admin-role-rules.ts`, `access-control.errors.ts`, `role-assignment.service.ts`, `admin-scope.service.ts`, `admin-accounts.service.ts` | New stable codes `DEPARTMENT_ADMIN_SCOPE_REQUIRED`, `SCOPES_REQUIRE_DEPARTMENT_ADMIN`, `UNKNOWN_CONTENT_DOMAIN`, `ROLE_ALREADY_ASSIGNED`, `ROLE_NOT_ASSIGNED`, `LAST_SUPER_ADMIN`, `INVITE_NOT_SENT`. Removing SUPER_ADMIN takes a transaction-scoped advisory lock and counts only live Super Admins. Removing DEPARTMENT_ADMIN removes its sections. The Phase 03 `AdminManagementPolicy` runs as well (defence in depth). |
| Permission seed `admin.manage` + mapping | `backend/prisma/seed.ts`, `access-control/permission-codes.ts` | `SUPER_ADMIN` only (PRD §3.4). Idempotent; seeded into dev (`neondb`) twice with the same result. |
| Admins table, invite form, edit roles/sections, confirmations, plain errors, nav item | `frontend/src/features/admin-accounts/**`, `frontend/src/app/dashboard/settings/admins/page.tsx`, `features/dashboard/nav.ts` | See Frontend. |
| shadcn components | `components/ui/{dialog,table,badge,native-select,checkbox,toast}.tsx`, `components/shared/pagination.tsx`, `button.tsx` (ghost, destructive) | Dialog, AlertDialog and Toast on Base UI; Select and Checkbox native; no `sonner` (ADR 0008 §9). |

## Files Changed

- New (backend): `src/access-control/{access-control.errors,admin-role-rules,admin-scope.service,content-domains.controller,permission-codes}.ts`,
  `src/access-control/dto/content-domain.dto.ts`, `src/access-control/{admin-role-rules,permission-codes}.spec.ts`,
  `src/auth/admin-accounts/{admin-accounts.controller,admin-accounts.service}.ts`,
  `src/auth/admin-accounts/dto/{account-access.dto,admin-account.dto,list-admin-accounts.query}.ts`,
  `src/auth/provisioning/account-provisioning.service.ts`, `src/members/account-directory.service.ts`,
  `test/admin-accounts.e2e-spec.ts`, `test/admin-invite.e2e-spec.ts`, `test/helpers/admin-harness.ts`.
- Changed (backend): `prisma/seed.ts` (permissions, `seedPermissions` export), `src/members/members.service.ts`,
  `src/members/members.module.ts`, `src/access-control/{access-control.module,role-assignment.service}.ts`,
  `src/auth/{auth.module,supabase-admin.service}.ts`, `src/audit/audit-actions.ts` (`admin_scopes`),
  `src/common/errors/{error-codes,app-exceptions}.ts`, `src/common/database/prisma.service.ts`
  (`MULTI_STEP_TRANSACTION_TIMEOUT_MS`), `test/foundation.e2e-spec.ts` (seed now has permissions),
  `test/helpers/fake-supabase.ts` (invite endpoint).
- New (frontend): `src/app/dashboard/settings/admins/{page,page.test}.tsx`, `src/features/admin-accounts/**`
  (types, roles, schemas + test, error messages, permissions, hooks, 10 components + view test),
  `src/components/ui/{dialog,table,badge,native-select,checkbox,toast}.tsx`,
  `src/components/shared/pagination.tsx`, `src/hooks/use-debounced-value.ts`, `e2e/admin-accounts.spec.ts`.
- Changed (frontend): `src/components/ui/button.tsx`, `src/features/dashboard/{nav,nav.test}.ts`,
  `e2e/dashboard.spec.ts` (sidebar now has two items for a Super Admin), `.env.example` (comments).
- Docs: `docs/decisions/0008-phase-06-admin-accounts.md`, this report, `plan.md` tracker,
  `DevelopmentStatus.md`.
- No migration and no schema change. No new dependency in either package.
- Not touched: members CRUD, settings, other dashboard sections (Must not touch).

## Backend

- Module boundaries: `auth` (already depending on `members` and `access-control`) hosts provisioning
  and the admin-accounts controller, so no cycle appears. `access-control` owns `user_roles`,
  `admin_scopes`, `content_domains`; `members` owns `members` and `membership_status_history`;
  each is reached only through its exported services.
- Response DTOs are built from explicit fields. The admin DTO includes `email` (Super Admin only);
  it never carries IEEE ID, student ID, phone or the auth user id (tested on the raw body).
- Multi-step transactions pass `timeout: 15 s` (`MULTI_STEP_TRANSACTION_TIMEOUT_MS`): Prisma's 5 s
  default is too short at the remote database's 100–300 ms round trips.

## Frontend

- `/dashboard/settings/admins` (Server Component) calls `getDashboardAccess()` and answers 403 without
  `admin.manage`; the sidebar shows "Admin accounts" only with that permission (ADM-04).
- Client view: heading, "Invite admin" button, toolbar (search debounced 300 ms, Show filter, Sort),
  table (name + email, "(you)" on the own row, role badges or "Member", sections, Manage), pagination
  ("Showing 1–20 of N accounts"), skeleton loading, empty state, plain error.
- Invite dialog: full name, email, role (with a one-line explanation per role), sections checkboxes
  shown only for Department Admin; the copy tells the admin to have roster members sign up instead.
- Manage dialog: current roles each with Remove (destructive AlertDialog stating the consequence,
  including "You will lose access to this page" for one's own Super Admin role), Department Admin
  sections form (Save enabled only when changed), Add a role form.
- Success messages are Base UI toasts in a polite live region. API error codes map to the backend's
  plain-language messages (ADM-01).

## Integration

- Super Admin (dev account) in a production build against the dev backend: Admin accounts in the
  sidebar, every account listed with its role, the Members filter, invite validation, Escape and
  focus return, and the refusal to remove the last Super Admin through the UI. All in Playwright,
  see Tests. The account still holds SUPER_ADMIN afterwards (asserted by the test).
- In the report, the Media Department Admin (scope GALLERY) created by the Super Admin
  (`plan.md` Integration tasks): exercised end to end in `admin-invite.e2e-spec.ts` against the real
  test database and a local Supabase stand-in reached through the real supabase-js. Supabase receives
  the invite with the service-role key and the `/auth/callback?next=/set-password` redirect; the
  member is ACTIVE with status history; roles are DEPARTMENT_ADMIN + MEMBER assigned by the Super
  Admin; scope GALLERY; four audit rows; the invited user's next request resolves the restricted
  role with no permissions, and `GET /admin/accounts` answers 403 to them.
- **Not exercised: a real invitation email.** It needs the Supabase invite template change and an
  address Supabase's built-in mailer will deliver to (Open items 1–2).

## Tests

| Check | Result |
|---|---|
| Backend `admin-accounts.e2e-spec.ts` (real Postgres test DB) | **38/38 pass** — 401; Member, Department Admin and Executive Admin get 403 `INSUFFICIENT_PERMISSION` on all six routes and nothing changes; list contents, privacy of the raw body, search, filters, pagination, 400s; promote with audit + next-request effect; rule violations 422/409/404/400; remove with sections and audit; last Super Admin (self, soft-deleted other, concurrent mutual removal → exactly one succeeds); scopes replace, no-op, empty, wrong role |
| Backend `admin-invite.e2e-spec.ts` | **18/18 pass** — Media Department Admin case (Supabase request, member, roles, history, audit without email, next-request restricted role); Executive Admin; 422/400/409 before any email; Supabase `email_exists` → 409, `email_address_not_authorized` → 422 `INVITE_NOT_SENT`, rate limit → 429, 500 → 503, nothing written; **compensation**: a racing sign-up takes the email → invited auth user deleted, no member, role, scope, history or audit row |
| Backend `members.e2e-spec.ts` after the `createMember` change | 6/6 pass (sequential and concurrent slug collisions) |
| Backend unit specs (`admin-role-rules`, `permission-codes`, `role-codes`) | 8/8 pass |
| Backend full regression (`npm test`) | **28 suites / 233 tests pass** (see "Backend regression" below) |
| Backend lint (ESLint + Prettier), typecheck, `nest build`, `prisma validate` | pass |
| Migrations from empty | all 3 applied to a new schema `phase06_migrate_check` in the test DB, `migrate diff` "No difference detected", schema dropped |
| Seed idempotency | foundation suite (seeds twice, exact counts incl. 1 permission / 1 mapping, admin.manage → SUPER_ADMIN only); dev seeded twice, same single mapping |
| Swagger | the six routes listed with bearer auth and their documented status codes |
| Frontend unit + RTL (`npx jest`) | **23 suites / 370 tests pass** (was 20 / 347); new: view/dialog suite (14), page guard (3), schemas/roles (5), nav (+1) |
| Frontend lint, typecheck, production build | pass; `/dashboard/settings/admins` is a dynamic route |
| Playwright (`admin-accounts.spec.ts` + `dashboard.spec.ts`, production build, Edge) | **11 passed, 2 skipped**. Skipped: the Phase 05 Member → 403 test and the Phase 06 restricted-admin journey, both because no MEMBER-only dev account exists |
| axe WCAG 2.1 A/AA | 0 violations on the admin-accounts page and with the invite dialog open (validation errors shown) |

### Backend regression

- Run because shared code changed (`createMember`, `RoleAssignmentService`, the seed, the
  transaction timeout constant): `npm test -- --forceExit`, the whole backend package against the
  real test database.
- **28 suites / 233 tests pass in one run** (655 s). It was 24 / 171 at Phase 04. The new suites are
  admin accounts, admin invite, admin-role rules and permission codes.

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend (`npm --prefix backend run start:dev`) and frontend
  (`npm --prefix frontend run dev`) running; sign in as the Super Admin (alpharabbit74).
- Route: `http://localhost:3000/dashboard/settings/admins` (also via the sidebar "Admin accounts").
- Checklist:
  1. Sidebar shows Overview and Admin accounts; the current item is tinted.
  2. Table: your row says "(you)" with a Super Admin badge; the other accounts show "Member";
     header row stays visible while scrolling the table; on a phone the table scrolls sideways.
  3. Toolbar: search narrows the list after a short pause; Show and Sort change it; the summary line
     and Previous/Next update. An impossible search shows the empty state (icon + muted line).
  4. Loading: skeleton rows on first load (best seen on a slow connection).
  5. Invite admin: dialog width and spacing on desktop and phone; role explanations; sections appear
     only for Department Admin; submitting empty shows the field errors in red under each field.
  6. Manage on a member: Add a role → Executive Admin → success toast bottom-right; the row's badge
     updates. Then Remove → the confirmation dialog (destructive outlined button) → toast.
  7. Manage on yourself → Remove Super Admin → the confirmation warns you would lose access; confirm →
     the red "only Super Admin" message appears inside the dialog and nothing changes.
  8. Department Admin with sections: Save sections is disabled until a box changes; unticking all
     shows the section error.
  9. Keyboard only: open/close each dialog (Enter, Escape), focus returns to the button; tab order
     inside dialogs; visible focus ring everywhere.
  10. Reduced motion: dialogs and toasts appear without scaling.

## Requirement Verification

- **PRD Phase 0 gate — Super Admin logs in, sees the dashboard** → Playwright "finds Admin accounts in
  the sidebar…" and Phase 05 dashboard tests (pass).
- **— creates a second admin with a restricted role** → `admin-invite.e2e-spec.ts` "a Media
  Department Admin (scope GALLERY)" (3 tests) and `admin-accounts.e2e-spec.ts` "makes a member a
  Department Admin with sections…" (pass). Browser journey written, skipped (no MEMBER-only account);
  real email round trip pending (Open items).
- **— a Member account cannot reach any `/dashboard` route** → Phase 05 guard unit tests;
  `admin-accounts.e2e-spec.ts` Member 403 on every admin route; demoted account 403 (pass). Browser
  test skipped (no MEMBER-only account).
- **— migrations run clean from zero** → empty-schema check above (pass).
- **ADM-01** (plain language) → `error-messages.ts`; RTL tests show the server's reasons
  ("already has an account…", "only Super Admin…"); no codes or JSON in the UI.
- **ADM-03** (search, filter, sort, pagination) → backend list tests (search, filters, sort,
  pagination, 400s); RTL "searches once typing pauses and filters by role…"; Playwright Members filter.
- **ADM-04** (nav by permission) → `nav.test.ts` "hides Admin accounts from admins without
  admin.manage"; page guard test; Playwright sidebar link.
- **ROLE-01** (server-side checks) → 403 for Member, Department Admin, Executive Admin on all six
  routes with no state change; policy check in the service.
- **ROLE-02** (scopes as data) → `admin_scopes` rows written/replaced/cleared; scope rule tests; the
  invited admin's session carries `scopes: ['GALLERY']`.
- **ROLE-03** (audit) → `ROLE_ASSIGN`, `ROLE_REMOVE`, `UPDATE admin_scopes` (before/after), member
  `CREATE` with `via: admin-invite`; no email in audit data (tests).
- **Architecture §82** "Executive Admin cannot manage Super Admin" → Executive Admin 403 deleting a
  Super Admin role; "Super Admin can manage roles" → promote/remove tests.
- **Plan testing tasks** — BT baseline (above); compensation with a fake Supabase (pass);
  last-Super-Admin protection (pass, incl. concurrency); audit rows (pass); E2E of the gate (partly
  skipped, see above).

## Issues Found

1. **Dialogs could not be clicked in a real browser (blocking, fixed).** `max-w-lg` resolves to the
   `lg` spacing token (24px) in this theme, so the dialog box collapsed to its padding (48px wide)
   and the backdrop received every click. jsdom does no hit-testing, so the RTL tests passed;
   Playwright found it. Fixed with the numeric scale (`max-w-128` / `max-w-112`), the convention the
   auth layout already documents.
2. **`createMember` inside one transaction exceeded Prisma's 5 s limit under concurrent same-name
   creates (blocking, fixed).** Five concurrent "Grace Hopper" members waited on each other inside a
   single long transaction. Fixed by using savepoints only when the caller passes a transaction and
   keeping the original short per-attempt transactions otherwise; the Phase 03 test passes again.
3. **Integration suites timed out connecting to the remote test database when seeding (blocking for
   the gate, fixed in the test harness).** The full seed's concurrent upserts opened more cold
   connections than the 5 s connect timeout allows. The admin harness now restores only the
   permission rows, sequentially (`seedPermissions`). No production code changed.
4. **Remote database latency (non-blocking, pre-existing).** During Playwright runs the dev backend
   logged two `Connection terminated due to connection timeout` errors on `/me/session` (5 s connect
   timeout to Neon), which showed the "dashboard couldn't load" message once; a rerun passed. The
   Phase 05 member test also once failed its 5 s sign-in wait. Same root cause as the known flaky
   backend tests.
5. **`npm run seed` does not read `backend/.env` (non-blocking, pre-existing).** The script needs
   `DATABASE_URL` in the shell environment; the comment in `seed.ts` says it reads `backend/.env`.
   This phase ran it as `node --env-file=.env dist-seed/prisma/seed.js` after `npm run seed`
   compiled it. Not changed (outside this phase's scope).

## Issues Fixed

- 1, 2 and 3 above.

## Open items (user)

1. **Supabase invite email template** (Dashboard → Authentication → Emails → Invite user): change the
   link to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite&next=/set-password`.
   With the default template the link returns the session in the URL fragment, which the server-side
   callback cannot read, and the invitee lands on "link expired" (ADR 0008 §7).
2. **Real invite round trip**: Supabase's built-in mailer delivers only to members of your Supabase
   organisation's team, a few emails per hour, until custom SMTP (Phase 45). Invite an address that
   is on that team from the page, open the email, set a password, sign in, and check the dashboard
   shows only Overview. If Supabase refuses, the page says the email could not be sent and nothing
   is created.
3. **A MEMBER-only dev account** for `E2E_MEMBER_*` in `frontend/.env.local` (the current one is
   your Super Admin account) and `E2E_ADMIN_*` set to the Super Admin, to run the two skipped
   browser tests. The account from item 2 can serve once its admin role is removed on the page.

## Acceptance Criteria

- Implementation gate: **PASS** for everything automatable here; the real email round trip and the
  two browser tests that need a MEMBER-only account are not exercised (Open items).
- Human visual review: **Pending user review**.

## Next Phase

- Not executed. Phase 07 (Audit Log Viewer) waits for the user's instruction.
