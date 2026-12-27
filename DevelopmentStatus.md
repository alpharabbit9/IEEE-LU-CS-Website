# Development Status — IEEE CS LU SB Chapter Website

> Last updated: 2026-12-27. `plan.md` is authoritative for phase order, scope, and acceptance criteria. This file is the detailed implementation/progress record. A phase remains **In progress** until the user accepts it; implementation and automated verification evidence do not imply acceptance. `plan.md` and this tracker must always show the same phase status.
>
> Visual review is user-owned. Historical screenshots or screenshot-related notes below are retained only as implementation history; Claude Code must not capture, inspect, compare, or assess screenshots. Current UI review state is recorded separately from automated test status.

## Tracker (must mirror `plan.md` Phase Tracker)

| # | Phase | Status | Progress note |
|---|---|---|---|
| 00 | Project Foundation & Document Reconciliation | In progress | Implementation reported; report written afterwards on 2026-12-27; user acceptance pending |
| 01 | Design System & App Shell | In progress | Implementation and automated verification reported; user visual review/acceptance pending |
| 02 | Database Foundation | In progress | Implementation and automated verification reported; user acceptance pending |
| 03 | Access Control & Auth Backend | In progress | Implementation and automated verification reported 2026-11-23; NC-06 confirmed by a real ES256 token on 2026-11-25 (Phase 04); user acceptance pending |
| 04 | Auth Frontend & Integration | In progress | Implementation and automated verification reported 2026-11-24, widened by the user to roster-gated sign-up (ADR 0006); signed-in journey verified against the real Supabase dev project 2026-11-25; visual review and acceptance pending |
| 05 | Dashboard Shell & Route Protection | In progress | Implementation and automated verification reported 2026-11-25 (ADR 0007); Member → 403 browser test passes since 2026-12-27 (local test accounts); visual review and acceptance pending |
| 06 | Admin Accounts & Role Assignment | In progress | Implementation and automated verification reported 2026-11-27 (ADR 0008); restricted-admin browser test passes since 2026-12-27 (local test accounts); real invite email round trip pending; visual review and acceptance pending |
| 07 | Audit Log Viewer | In progress | Implementation and automated verification reported 2026-11-30 (ADR 0009); signed-in browser journey passes since 2026-12-27 (local test accounts); visual review and acceptance pending |
| 08 | Site Settings & Navigation — Backend | In progress | Implementation and automated verification reported 2026-12-01 (ADR 0010); backend only, no visual review; acceptance pending |
| 09 | Site Settings & Navigation — Dashboard, Header & Footer | In progress | Implementation and automated verification reported 2026-12-01 (ADR 0011); visual review and acceptance pending |
| 10 | About Page | In progress | Implemented and tested 2026-12-26 (ADR 0012); user review and acceptance pending |
| 11 | Sponsors & Collaborations — Backend & Storage Foundation | In progress | Implemented and tested 2026-12-26 (ADR 0013); user review and acceptance pending |
| 12 | Sponsors & Collaborations — Frontend | In progress | Implemented and tested 2026-12-26 (ADR 0014); user review and acceptance pending |
| 13 | Contact Form & Email Service | In progress | Implemented and tested 2026-12-26 (ADR 0015); user review and acceptance pending |
| 14 | Join Applications — Backend | In progress | Implemented and tested 2026-12-26 (ADR 0016); backend only; user review and acceptance pending |
| 15 | Join Applications — Frontend & Integration | In progress | Implemented and tested 2026-12-26 (ADR 0017); user review and acceptance pending |
| 16 | Home Page, Part 1 | In progress | Implemented and tested 2026-12-26 (ADR 0018); hero photo missing (NC-04); user review and acceptance pending |
| 17 | Members — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0019); backend only; user acceptance pending |
| 18 | Members — Admin Dashboard UI | In progress | Implemented and tested 2026-12-27 (ADR 0020); user visual review and acceptance pending |
| 19 | Members — Public Directory, Profile & /me | In progress | Implemented and tested 2026-12-27 (ADR 0020); user visual review and acceptance pending |
| 20 | Events — Backend Core | In progress | Implemented and tested 2026-12-27 (ADR 0021); backend only; user acceptance pending |
| 21 | Events — Frontend Core | In progress | Implemented and tested 2026-12-27 (ADR 0023); user visual review and acceptance pending |
| 22 | Event Registration — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0024); backend only; user acceptance pending |
| 23 | Event Registration — Frontend & Integration | In progress | Implemented and tested 2026-12-27 (ADR 0024); user visual review and acceptance pending |
| 24 | Event Participation | In progress | Implemented and tested 2026-12-27 (ADR 0025); user visual review and acceptance pending |
| 25 | Organization — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0026); backend only; user acceptance pending |
| 26 | Organization — Dashboard UI | In progress | Implemented and tested 2026-12-27 (ADR 0026); user visual review and acceptance pending |
| 27 | Organization — Public Pages & Member Journey | In progress | Implemented and tested 2026-12-27 (ADR 0027); user visual review and acceptance pending |
| 28 | Moderation & Achievements — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0028); backend only; user acceptance pending |
| 29 | Moderation & Achievements — Frontend & Integration | In progress | Implemented and tested 2026-12-27 (ADR 0029); user visual review and acceptance pending |
| 30 | Certificates — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0030); backend only; user acceptance pending |
| 31 | Certificates — Dashboard UI | In progress | Implemented and tested 2026-12-27 (ADR 0031); user visual review and acceptance pending |
| 32 | Certificates — Public Verification & Member Certificates | In progress | Implemented and tested 2026-12-27 (ADR 0031); user visual review and acceptance pending |
| 33 | Posts — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0032); backend only; user acceptance pending |
| 34 | Posts — Frontend & Integration | In progress | Implemented and tested 2026-12-27 (ADR 0032); user visual review and acceptance pending |
| 35 | Projects / Innovations | In progress | Implemented and tested 2026-12-27 (ADR 0033); user visual review and acceptance pending |
| 36 | Publications | In progress | Implemented and tested 2026-12-27 (ADR 0034); user visual review and acceptance pending |
| 37 | Gallery — Backend | In progress | Implemented and tested 2026-12-27 (ADR 0035); backend only; user acceptance pending |
| 38 | Gallery — Frontend & Integration | In progress | Implemented and tested 2026-12-27 (ADR 0035); user visual review and acceptance pending |
| 39 | History Timeline | In progress | Implemented and tested 2026-12-27 (ADR 0036); user visual review and acceptance pending |
| 40 | Statistics & Impact Numbers | In progress | Implemented and tested 2026-12-27 (ADR 0037); user visual review and acceptance pending |
| 41 | Home & Dashboard Overview Completion | In progress | Implemented and tested 2026-12-27 (ADR 0038); user visual review and acceptance pending |
| 42 | SEO | In progress | Implemented and tested 2026-12-27 (ADR 0039); user visual review and acceptance pending |
| 43 | Dark Mode | In progress | Implemented and tested 2026-12-27 (ADR 0040); user visual review and acceptance pending |
| 44 | Accessibility & Performance Sweep | In progress | Implemented and tested 2026-12-27; user visual review and acceptance pending |
| 45 | Observability & Deployment | In progress | Implemented and tested 2026-12-27 (ADR 0041); nothing deployed: hosts and accounts are open (NC-16); user visual review and acceptance pending |
| 46 | Backups, Ownership & Handover | In progress | Implemented and tested 2026-12-27 (ADR 0042); backup storage, keys and owners are open; user acceptance pending |

---

## Final checks, 2026-12-27

Run in a copy of the code with the patched packages of ADR 0043, against local PostgreSQL and a local
stand-in for Supabase:

| Check | Result |
|---|---|
| Backend tests | 701 pass. Three files (78 tests) first timed out while starting on a busy computer, and passed when run again |
| Frontend tests | 616 pass |
| Browser tests | all 29 files pass, none skipped. Two outdated tests were corrected |
| Accessibility (axe) | every page passes, light on a desktop and dark on a phone |
| Lint, types, production build | pass in both apps |
| Database | 19 migrations build an empty database without drift; the seed changes nothing the second time |
| Lighthouse | `docs/verification/phase-44/lighthouse.md` |

**These frontend results are for the code as it was at 16:00.** A separate session has restyled the frontend since
(168 files, uncommitted). That version needs its own run of the frontend and browser tests.

The dev database has all migrations, the seed and the example data. The project's `node_modules` still hold
the old packages: stop the dev servers and run `npm install` in `backend/` and `frontend/`.

---

## Status semantics

- **Not started:** implementation has not begun.
- **In progress:** implementation, automated verification, or user acceptance is still outstanding. This includes code that is implemented and tested but not yet accepted by the user.
- **Complete:** the user has accepted the phase and both progress records have been updated.

`Pending user review`, `Approved by user`, and `Changes requested` describe the separate human visual-review state for UI phases; they do not replace the phase status.

## Phase 00 — Project Foundation & Document Reconciliation

Status: IN PROGRESS — implementation reported complete; automated evidence recorded; completion report written afterwards (`docs/verification/phase-00/report.md`); user acceptance pending.

Implemented (per `plan.md` § Phase 00 scope):
- Backend skeleton (NestJS 12, ESM): validated env config (fail fast), global `ValidationPipe`
  (whitelist, forbid unknown, transform), Helmet, CORS restricted to `FRONTEND_ORIGIN`,
  global default throttler, `/api` prefix with `v1` versioning, Swagger at `/api/docs`
  (non-production), `GET /api/v1/health` (app + DB ping, 503 when DB down).
- Stable error envelope + request-id + structured JSON logging (no secrets) — `docs/decisions/0002-*`.
- Prisma 7 with `@prisma/adapter-pg` datasource/generator only (no models), `PrismaService`
  in `common/database/`, Jest 30 + Supertest, ESLint 10 + Prettier.
- Frontend skeleton (Next 16, React 19, Tailwind 4, `src/`): boilerplate removed, minimal root
  layout with empty `<main>` at `/`, env validation (`NEXT_PUBLIC_*` only), Jest via
  `next/jest` + React Testing Library, Playwright configuration for automated functional/E2E tests, ESLint 9. The earlier implementation record also mentioned a screenshot-capture helper; it is legacy history only and is not part of the current Claude workflow or phase gate.
- Repo: `.gitignore` extended, per-package `.env.example`, local PostgreSQL instead of
  `docker-compose.yml` (user-approved RD-07 variant, ADR 0001), CI
  (`.github/workflows/ci.yml`: install → lint → typecheck → test → build → `prisma validate`),
  root `README.md`, `docs/decisions/0001-foundation-decisions.md`, `docs/verification/` convention.
- Decisions recorded: ADR 0001 (RD-01 two packages, RD-07 local Postgres, RD-14 RTL/Playwright/axe,
  Node 24, Prisma 7 adapter exception, version pins) and ADR 0002 (error envelope, health shape).

Tests:
- Supertest: health 200 with DB status; unknown route → standard 404 envelope; invalid body → 400
  envelope; env validation fails fast; default throttle → 429.
- Frontend smoke render test; full CI-equivalent run green from clean clone (`npm ci` per package).
- Backend regression suite still green at Phase 01 check: 12 suites, 52 tests pass.

Validation:
- Architecture: PASS (modular monolith skeleton only, Architecture §16–17 layout; no business logic
  in controllers; no domain code).
- Schema: PASS (no models/migrations by design; Prisma datasource only).
- PRD requirements: N/A (no product feature in this phase).

Human review state: Pending user review (empty root shell at `/`).

Known issues / follow-ups:
- The report was written afterwards, on 2026-12-27.
- RD-07 implementation deviation: no `docker-compose.yml`; the implementation record says the user approved the manually provisioned PostgreSQL variant in ADR 0001. Verify the actual ADR in the repository before changing this decision. Contributor setup is documented in `README.md` and must use a reachable PostgreSQL `DATABASE_URL`.
- Historical screenshot files, if present, are not required evidence and must not be generated or assessed by Claude.

---

## Phase 01 — Design System & App Shell

Status: IN PROGRESS — implementation and automated verification reported complete 2026-10-02; user visual review/acceptance pending (see `docs/verification/phase-01/report.md`).

Implemented (per `plan.md` § Phase 01 scope):
- `styles/tokens.css`: one custom property per token in `design.md` §2–5 + §8 motion tokens,
  light in `:root`, dark in `:root[data-theme="dark"]`; only file allowed raw colours.
- `styles/theme.css`: Tailwind mapping to tokens (colour/spacing/type utilities, `page-container`,
  `type-*`); Tailwind default palette removed so colours cannot bypass tokens.
- `styles/base.css`: 2px `text-primary` focus ring + 2px offset (unremovable),
  `prefers-reduced-motion` reset, base `bg-page`/`text-primary`.
- Font: General Sans variable (`woff2`, 400/500/600) via `next/font/local`, `display: swap`;
  fetched at build by `frontend/scripts/fetch-fonts.mjs` (SHA-256 pinned), never committed
  (public-repo licence restriction) — ADR 0003 §1 (RD-15).
- shadcn/ui configured by hand (`components.json`, `cn` in `src/lib/utils.ts`); no components added.
- Root layout: `<html lang="en">`, skip link, near-black header bar (`surface-inverse #161316`,
  ADR 0003 §2) with chapter logo only (no links), `<main id="main-content">` in shared `AppShell`,
  minimal footer (copyright line, no links).
- Assets (FA convention, RD-23): `frontend/public/assets/brand/ieeelogo.png` (chapter-supplied,
  white lettering — hence dark header) + first row of `docs/assets-manifest.md`.
- `design.md` v0.4: approved contrast corrections (OKLCH lightness only), new `surface-inverse`
  and `border-strong` tokens, §7 stand-in photo exception (NC-21), §9 field outline, §10 ratios.

Tests:
- Unit: 8 suites, 236 tests PASS — token completeness (light + dark), Tailwind mapping,
  23 documented contrast pairs × 2 modes (all meet target after corrections) + text hierarchy,
  no-raw-colour guard (verified it fails when a violation is planted), layout render
  (skip link first in tab order, landmarks, logo alt, no header/footer links), `cn` merging.
- Browser (Playwright, Edge, fresh production build): 11 tests PASS — tokens in browser
  (`#F7EAE2` page / `#161316` ink), dark switch on `data-theme`, type scale at 375/1280,
  font load with CLS < 0.01, no horizontal scroll, skip-link keyboard flow, focus-ring layer,
  reduced-motion collapse.
- axe WCAG 2.1 A/AA at 375/768/1280: 0 violations.
- `lint`, `typecheck`, `build`: PASS. Lighthouse (production, mobile median of 3):
  Accessibility 100, Performance 92, Best practices 100, SEO 100, CLS 0.000.
- Backend untouched; regression run: 12 suites, 52 tests PASS.

Validation:
- Architecture: PASS (no `backend/**` touched; tokens/mapping/layout only).
- Schema: PASS (no DB surface).
- PRD requirements: NFR-10 PASS (tokens + guards), NFR-02 PASS (axe 100, focus, motion),
  NFR-09 PASS (dark values defined; toggle is Phase 43), NFR-01 PASS (responsive, no overflow).

Historical visual evidence (not a Claude gate):
- The prior implementation record notes `docs/verification/phase-01/` captures at 375×812, 768×1024, and 1280×800 and a logo-size adjustment. These are historical notes only. Current visual approval belongs to the user; Claude must not repeat screenshot capture or comparison.

Human review state: Pending user review (root shell, responsive layout, keyboard focus, skip link, reduced-motion behavior, and screen-reader smoke test).

Known issues / follow-ups:
- Favicon deferred until IEEE branding rules confirmed (Q-11).
- Font fetch needs network access on clean checkout and in CI; checksum fails build on purpose
  if Fontshare changes the file.
- Cosmetic: logo PNG carries ~8px transparent padding (mark sits 8px right of footer text on desktop).
- Windows-only noise: `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` after Playwright
  exit; does not affect results.
- User-run: screen-reader smoke test of skip link still needs a person.

---

## Phase 02 — Database Foundation

Status: IN PROGRESS — implementation and automated verification reported 2026-10-18; user acceptance pending (see `docs/verification/phase-02/report.md` and `docs/decisions/0004-phase-02-database-foundation.md`).

Implemented (per `plan.md` § Phase 02 scope):
- Prisma models for the ten in-scope tables: `Member`, `MembershipStatus`, `MembershipStatusHistory`,
  `Role`, `Permission`, `RolePermission`, `UserRole`, `ContentDomain`, `AdminScope`, `AuditLog`
  (schema.md §7–8, §23; singular PascalCase → plural snake_case via `@@map`).
- Migration `0001_foundation` (generated from empty with `prisma migrate diff --from-empty --to-schema`,
  applied with `prisma migrate deploy`); UUID PKs via `gen_random_uuid()`, `TIMESTAMPTZ(6)`, `DATE`,
  soft-delete `deleted_at` on `members`, FK delete rules (RESTRICT for history/status, CASCADE for
  junctions), the in-scope indexes only.
- Idempotent seed (`prisma/seed.ts`): 4 roles, 4 membership statuses, 9 content domains; no
  permissions (RD-10), no members. Run via `npm run seed` (compiled through `tsconfig.seed.json`
  because the generated client is TS and `prisma/` is outside the Nest build).
- Decisions recorded in ADR 0004: NC-01 (added `email`, `phone`, `student_id`, and user-requested
  `ieee_id` to `members` — nullable, private-by-default; email/student_id/ieee_id UNIQUE), NC-02/RD-04
  (no RLS, no `users` table, auth user ids are plain UUIDs with no FK), RD-03 (migrations per phase).

Tests:
- Full backend suite: 13 suites, 67 tests PASS (was 12/52 at Phase 01; +`foundation.e2e-spec.ts`).
- Integration tests against the real `ieee_lu_cs_test` DB (with a guard that refuses any other DB):
  exactly ten tables exist; `audit_logs` append-only; seed idempotent (4/4/9, 0 permissions,
  0 members); documented seed codes; unique constraints (role/status/domain code, member slug,
  user_id, email, ieee_id); FK RESTRICT on status (member + history); FK CASCADE on the role
  junction; member defaults (`privacy_settings` `{}`, timestamps, nullable `user_id`/`deleted_at`).

Validation:
- Historical validation record (called “Standard Gate” at the time): `lint`, `typecheck`, `build`, `prisma validate` PASS. Migration applies from zero on
  dev (`neondb`) and test (`ieee_lu_cs_test`); `prisma migrate diff` reports no drift;
  `prisma migrate status` up to date.
- Architecture: PASS (schema/migration/seed only; no module, endpoint, auth logic; `frontend/**`
  untouched). Schema: PASS (schema.md §7–8, §23 + ADR 0004). PRD: N/A (no product feature).

Known issues / follow-ups:
- New requirement raised at the gate (out of scope here): an IEEE member roster + `ieee_id`
  confirmation at account creation — to be designed in the account-creation/applications phase
  (Phase 03/14–15) with its own schema addition and ADR (ADR 0004). Confirmed 2026-11-23: not part
  of Phase 03 (its plan block does not include it); Phase 06 or 14–15. **Update 2026-11-24:** built
  in Phase 04 at the user's request (ADR 0006): roster imported as member records, sign-up matches
  IEEE ID + name.
- Dev DB is Neon (not local Postgres as ADR 0001 §2 assumed); test DB is a separate Neon database
  `ieee_lu_cs_test` (not a Neon branch). Recorded in ADR 0004.
- `pg_trgm` GIN index on `members.full_name` (schema.md §29) deferred to Phase 17 (name search).
- `user_roles.assigned_by` is nullable to allow the Phase 03 Super Admin bootstrap.
- CI `DATABASE_URL` must point at its Postgres service for `migrate deploy` + tests; not re-verified
  this phase (no CI run).

---

## Phase 03 — Access Control & Auth Backend

Status: IN PROGRESS — implementation and automated verification reported 2026-11-23; Supabase
signing-key confirmation (NC-06) and user acceptance pending (see `docs/verification/phase-03/report.md`
and `docs/decisions/0005-phase-03-access-control-and-auth.md`). Built on Phases 00–02, which remain
unaccepted, with the user's explicit authorisation.

Implemented (per `plan.md` § Phase 03 scope; reconciled from an unreviewed 2026-10-18 draft):
- Global `JwtAuthGuard` + `@Public()`; Supabase JWT verification with **ES256/RS256 only** against
  the project's published keys (no HS256, no shared secret); key-set outage → 503
  `AUTH_PROVIDER_UNAVAILABLE`.
- Principal resolved from PostgreSQL on every request (no cache; JWT role claims ignored);
  `@RequirePermission()` + `PermissionsGuard` (no Super Admin bypass); `ScopeService`;
  admin-account policy (managing any admin needs Super Admin).
- `AuditService` (append-only, transaction-capable, explicit `{ userId } | { system }` actor);
  migration `0001a_audit_system_actor` makes `audit_logs.actor_user_id` nullable for system
  operations (applied to dev and test).
- `MembersService.createMember()` with IA-01 slugs (fixed collision detection under
  `@prisma/adapter-pg`); `GET /api/v1/me/session` → `SessionDto`; Swagger bearer auth.
- `bootstrap:super-admin`: first Super Admin only (guard + advisory lock), system audit actor,
  `ACTIVE`, `assigned_by` NULL.
- ADR 0005 corrected (earlier "Accepted" status was wrong) and now records the user-approved
  decisions D1–D13.

Tests:
- New: 6 integration suites (authentication, provider outage, authorization, members, audit,
  bootstrap) and 2 unit suites (slug, role codes); extended env-validation and filter specs.
- Full backend suite: 21 suites, 145 tests PASS (was 13/67 at Phase 02). Defects the new tests
  found and that were fixed: slug-collision detection under the Prisma driver adapter, an ESM import
  cycle in the bootstrap script, and Prisma's transaction wait being shorter than a cold
  remote-database connection.

Validation:
- `tsc`, ESLint, Prettier (all files except the untracked `backend/ieee_members.json`), build and
  `prisma validate` pass. Migrations apply from an empty schema with no drift; dev and test have no
  drift. Configuration smoke check against the real Supabase key endpoint passes.
- Architecture: PASS (backend only; guards server-side; module boundaries kept). Schema: one
  approved deviation (nullable audit actor, ADR 0005 §4). PRD: ROLE-01/02/03, IA-01 verified.

Human review state: N/A (backend-only phase).

Known issues / follow-ups:
- NC-06: confirm in Supabase Dashboard → Project Settings → JWT Keys that the current key is ECC
  (P-256) or RSA. Issuer/audience defaults unverified against a real token until Phase 04.
  **Update 2026-11-25:** confirmed in Phase 04. The project publishes one EC P-256 key, and a real
  session token passed the backend's signature, issuer and audience checks (`/me/session` 200).
- `backend/ieee_members.json` (untracked, not created by Claude, appears to list people) is not
  git-ignored and fails `prettier --check`; the user decides where it belongs. **Update
  2026-11-24:** it was in fact committed in `005fe37` (pushed). Phase 04 untracked and git-ignored it
  at the user's choice (ADR 0006 §6); it remains in that commit's history.
- Bootstrap writes no initial membership-status-history row (Phase 06 introduces it).
- Phase 03 changes are uncommitted on `phase/03-access-control-auth` (baseline `a741b0d`).

---

## Phase 04 — Auth Frontend & Integration (+ roster-gated sign-up)

Status: IN PROGRESS — implementation and automated verification reported 2026-11-24; user setup in
Supabase/`backend/.env`, the signed-in E2E journey, human visual review and user acceptance pending
(see `docs/verification/phase-04/report.md` and `docs/decisions/0006-*.md`).

Scope change (user request, 2026-11-24): only members on the club roster may create an account,
matched by IEEE ID + full name. This replaces NC-07's "approval-only via invite" default and adds
backend/DB work to a phase planned as frontend-only. Recorded in ADR 0006.

Implemented:
- Backend: roster import script (`npm run roster:import -- <file>`, members ACTIVE, no account,
  idempotent); `POST /api/v1/accounts` (public, 10/min): roster match → Supabase Admin API creates a
  confirmed user → member link + MEMBER role + audit in one transaction, compensation deletes the
  Supabase user on failure; new error codes `INVALID_IEEE_ID`, `ACCOUNT_ALREADY_EXISTS`,
  `EMAIL_ALREADY_REGISTERED`, `STUDENT_ID_ALREADY_REGISTERED`, `WEAK_PASSWORD`;
  `RoleAssignmentService` (access-control); `MemberAccountsService` (members); required env
  `SUPABASE_SERVICE_ROLE_KEY`; migration `0002_member_section`.
- Frontend: server-side Supabase with HttpOnly/SameSite=Lax cookies; `src/proxy.ts` (Next 16 name for
  middleware) refreshing the session and redirecting signed-out `/me/**`, `/dashboard/**`; `/login`,
  `/register`, `/forgot-password`, `/set-password`, `/auth/callback`; logout Server Action; API proxy
  `app/api/proxy/[...path]`; server/browser API clients; TanStack Query provider; `useSession()`;
  header Login / Profile ▾ (Logout only); Button, Input, Label, Form field, Alert primitives.
- `backend/ieee_members.json` untracked and git-ignored.

Tests:
- Backend: new accounts (16), roster import (5), roster identity (4) suites; env spec extended. Full
  suite 24 suites / 171 tests; best full run 170/171, the remaining failure intermittent and moving
  between suites because of remote test-database latency (every suite passes on its own; see report).
- Frontend: 15 suites / 304 unit+RTL tests; Playwright 29 passed, 1 skipped (signed-in journey needs
  `E2E_MEMBER_EMAIL`/`E2E_MEMBER_PASSWORD`); axe 0 violations on all auth routes; Lighthouse `/login`
  accessibility 100, Home performance 96 / accessibility 100.

Validation:
- Lint, typecheck, build pass in both packages; `prisma validate`; migrations from empty with no
  drift; dev and test without drift; Swagger documents the new endpoint.
- Architecture: business rules in NestJS services; proxy forwards only; no browser Supabase client.
  Schema: one addition (`members.section`, ADR 0006 §5). PRD: NFR-05, APP-03 (set-password page), plus
  the changed NC-07.

Human review state: Pending user review (checklist in the report).

Known issues / follow-ups:
- User setup (2026-11-25): service-role key added and working; roster imported into dev (35 members,
  idempotent re-run); the user registered through `/register` (1 linked member); NC-06 settled (real
  ES256 token verified by the backend). Auth E2E 19/19 with the signed-in journey, run on the dev
  server. Still for the user to confirm in the Supabase dashboard: Site URL + `/auth/callback`
  redirect URL, public sign-up off.
- Not yet exercised: a real reset/invite email round trip; the `Secure` cookie flag in a browser
  (production mode only, unit-tested).
- Email not verified at sign-up (ADR 0006 §4); backend rate limiter sees the Next server address
  (Phase 45); `/login` Lighthouse performance 85 (not a Phase 04 criterion; Phase 44).
- `@hookform/resolvers` is not named in TechStack.md (ADR 0006 §9); user OK pending.
- Roster data remains in pushed commit `005fe37`.
- Backend integration tests are intermittently flaky against the remote Neon test database (slow or
  refused first connections); a local or same-region test database would remove this.
- Phase 04 changes are uncommitted.
- Found in Phase 05 (2026-11-25): Next 16's dev server logged Server Action arguments, so the
  sign-in and register passwords appeared in the dev log. Fixed with `logging.serverFunctions: false`
  in `next.config.ts` (Phase 05 report, Issues 1–2).
- The `E2E_MEMBER_*` account was promoted to Super Admin in Phase 05 (ADR 0007 §7). The signed-in
  auth journey still passes because it checks only that MEMBER is among the roles.

---

## Phase 05 — Dashboard Shell & Route Protection

Status: IN PROGRESS — implementation and automated verification reported 2026-11-25; Member → 403
browser test pending a MEMBER-only dev account; human visual review and user acceptance pending
(see `docs/verification/phase-05/report.md` and `docs/decisions/0007-*.md`).

Decisions (ADR 0007):
- The user chose Base UI (`@base-ui/react`) as the shadcn primitive library.
- The user chose to promote their own account to the dev database's first Super Admin.
- `forbidden()` with `experimental.authInterrupts` for a real 403.
- DropdownMenu deferred: the shell's only menu is the Phase 04 Profile menu.
- The dashboard renders inside the site header and footer.

Implemented:
- `getDashboardAccess()` (React `cache`), called by the dashboard layout and every page:
  - signed out → `/login?next=/dashboard`;
  - no live member or no admin role → HTTP 403 page (`app/forbidden.tsx`), never a redirect;
  - API down → plain-language "couldn't load" message.
- `noindex` through metadata plus an `X-Robots-Tag` header on `/dashboard/**`.
- `DASHBOARD_NAV` config keyed by permission (Overview only); desktop sidebar; mobile left drawer on
  a Base UI Sheet; `stores/ui.store.ts` (Zustand, drawer open state only).
- Overview with its empty state; `loading.tsx` skeleton; `components/ui/{sheet,skeleton}.tsx`.
- `zustand` and `@base-ui/react` added. `next.config.ts` also turns off dev Server Action argument
  logging.
- Dev DB: the user's account now holds SUPER_ADMIN, written by the bootstrap script with its audit row.

Tests:
- Frontend 20 suites / 347 unit+RTL tests (5 new suites, 43 tests).
- Playwright dashboard spec 7 passed, 1 skipped (Member → 403: no MEMBER-only account).
- Full Playwright on a production build: 36 passed, 1 skipped.
- 0 axe violations on the Overview and with the drawer open.

Validation:
- Lint, typecheck and production build pass.
- Backend untouched, so backend gates were not run.
- Lighthouse not applicable: Home not touched, the dashboard is not a public page.

Human review state: Pending user review (checklist in the report).

Known issues / follow-ups:
- The Member → 403 browser test runs only once a MEMBER-only dev account exists (set
  `E2E_MEMBER_*` to it and `E2E_ADMIN_*` to the admin account in `frontend/.env.local`).
- Playwright failure artifacts (`test-results/`, git-ignored) contain typed form values,
  passwords included; delete them after failed runs.
- Phase 05 changes are uncommitted.

---

## Phase 06 — Admin Accounts & Role Assignment

Status: IN PROGRESS — implementation and automated verification reported 2026-11-27; the real
invitation email round trip, the restricted-admin browser journey, human visual review and user
acceptance pending (see `docs/verification/phase-06/report.md` and `docs/decisions/0008-*.md`).

Decisions (ADR 0008):
- User choice: every account is listed with its role ("Member" when it holds no admin role); the
  Super Admin promotes members from the list; the email invite is for people without an account.
- `admin.manage` seeded for SUPER_ADMIN only; invited accounts get MEMBER + the chosen admin role,
  status ACTIVE with an initial status-history row; Base UI Dialog/AlertDialog/Toast, native
  select and checkbox, no `sonner`.

Implemented:
- Backend: `provisionAccount` (Supabase invite → one transaction → compensation);
  `createMember(input, tx?)` with per-attempt savepoints; `GET/POST /api/v1/admin/accounts`,
  `POST …/:memberId/roles`, `DELETE …/:memberId/roles/:roleCode`, `PUT …/:memberId/scopes`,
  `GET /api/v1/admin/content-domains`, all `admin.manage`; rules (Department Admin needs a section,
  sections only for that role, last live Super Admin protected under an advisory lock, Executive
  Admin cannot manage admins); seven new error codes; audit `ROLE_ASSIGN`, `ROLE_REMOVE`,
  `UPDATE admin_scopes`, member `CREATE` via `admin-invite`.
- Frontend: `/dashboard/settings/admins` (403 without `admin.manage`), sidebar item "Admin accounts",
  accounts table with search/filter/sort/pagination, invite dialog, manage-access dialog (remove
  with confirmation, add role, edit sections), toasts, plain-language errors; UI primitives dialog,
  table, badge, native select, checkbox, toast, pagination; Button ghost and destructive.
- Dev DB: `admin.manage → SUPER_ADMIN` seeded. `alpharabbit74@gmail.com` already held SUPER_ADMIN
  (Phase 05) and now has `admin.manage`.

Tests:
- Backend: `admin-accounts.e2e-spec.ts` 38/38, `admin-invite.e2e-spec.ts` 18/18, members 6/6,
  unit specs 8/8; full regression 28 suites / 233 tests pass in one run.
- Frontend: 23 suites / 370 tests; Playwright 11 passed, 2 skipped (no MEMBER-only account);
  axe 0 violations on the page and the open invite dialog.

Validation:
- Lint, typecheck and build pass in both packages; `prisma validate`; migrations apply to an empty
  schema with no drift (no new migration); seed idempotent; Swagger lists the six routes.
- Architecture: module ownership kept (auth composes members and access-control services), no
  cycle. Schema: no change. PRD: ADM-01, ADM-03, ADM-04, ROLE-01/02/03 (traceability in the report).

Human review state: Pending user review (checklist in the report).

Known issues / follow-ups:
- User setup: change the Supabase "Invite user" email template to the `token_hash` link
  (ADR 0008 §7) and invite an address Supabase's built-in mailer delivers to (organisation team
  members only until custom SMTP, Phase 45).
- The restricted-admin and Member → 403 browser tests need a MEMBER-only `E2E_MEMBER_*` account.
- `npm run seed` needs `DATABASE_URL` in the shell (it does not read `backend/.env`, despite its
  comment); `node --env-file=.env dist-seed/prisma/seed.js` works. Pre-existing.
- Remote Neon latency still causes occasional 5 s connection timeouts (dev backend and tests).
- Phase 06 changes are uncommitted.

---

## Phase 07 — Audit Log Viewer

Status: IN PROGRESS — implementation and automated verification reported 2026-11-30; the signed-in
browser journey, human visual review and user acceptance pending (see
`docs/verification/phase-07/report.md` and `docs/decisions/0009-*.md`).

Implemented:
- Backend: `GET /api/v1/admin/audit-logs` (`audit.read` → Executive Admin, Super Admin); filters
  actor (name/email), action, entity type, date range; offset pagination, `created_at DESC, id DESC`;
  DTO with actor and subject names and computed changed fields; private fields redacted; no raw
  payloads, ids, IP or user agent. `AuditLogsModule` (separate, avoids a module cycle);
  `MemberLookupService` in members.
- Frontend: `/dashboard/audit` ("Activity log") with filters, table, right-hand details panel in
  plain words; Overview "Recent activity" widget for `audit.read`; Sheet gained a right side.
- Dev DB: `audit.read` seeded (seed idempotent).

Tests:
- Backend: audit-logs e2e 19/19, unit 23; full regression 30 suites / 273 tests (one Phase 06 test
  hit a Neon connection drop in the full run and passed 38/38 alone).
- Frontend: 26 suites / 391 tests; lint, typecheck, build pass. Playwright (Chromium installed
  2026-11-30 with the user's OK): 47 tests, 34 passed, 13 skipped (signed-in), 0 failed.

Validation:
- Backend lint, typecheck, build, `prisma validate`; Swagger lists the route; no schema change.
- Real dev data read through the service: role assignments readable, no email or IEEE ID present.

Human review state: Pending user review (checklist in the report).

Known issues / follow-ups:
- Set `E2E_ADMIN_*` (Executive/Super Admin) and `E2E_MEMBER_*` (MEMBER-only) in
  `frontend/.env.local` to run the 13 signed-in browser tests (audit, Phases 04–06).
- Dev audit rows from before the 2026-11-30 Supabase project switch point at old auth ids, so their
  subjects show no name.
- Remote Neon flakiness unchanged.
- Phase 07 changes are uncommitted.

---

## Phase 08 — Site Settings & Navigation — Backend

Status: IN PROGRESS — implementation and automated verification reported 2026-12-01; user
acceptance pending (see `docs/verification/phase-08/report.md` and `docs/decisions/0010-*.md`).
Run while Phase 07 was still being finished in a parallel session, with the user's OK (ADR 0010 §0).

Implemented:
- Migration `0003_settings_navigation`: `site_settings`, `navigation_items` (enum location,
  self-FK RESTRICT, CHECKs: child needs URL, not own parent, order ≥ 0, non-blank label).
- Settings registry (9 schema §24 keys, validator per key); `GET /api/v1/settings/public`
  (registry public keys only, in-process cache invalidated on write, `Cache-Control`);
  `GET/PATCH /api/v1/admin/settings` (all-or-nothing, audit per changed key).
- Navigation: `GET /api/v1/navigation?location=` (visible tree, `required_permission` filtered,
  optional sign-in via `@IdentifyIfSignedIn()`); admin `GET/POST /admin/navigation`,
  `PATCH/DELETE /admin/navigation/:id`, `PUT /admin/navigation/order`; depth 2, no cycles,
  same-site path or https URL; row locks; audit for every write.
- `settings.manage` → SUPER_ADMIN only (NC-05); URL-less top-level headings (NC-14).
- Seeds: `chapter.name` (create-if-missing), HEADER Home (`/`) only. Dev DB migrated and seeded.
- Public read contract for Phase 09 in ADR 0010 §6.

Tests:
- settings e2e 13/13, navigation e2e 21/21 (incl. concurrent-move race), unit specs pass;
  targeted regression 19 suites / 181 tests; full regression 34 suites / 332 tests.

Validation:
- Backend lint, typecheck, build, `prisma validate`; migrations from empty with no drift; CHECK
  verified; seed idempotent (test and dev).

Human review state: N/A (backend only).

Known issues / follow-ups:
- Deleting the seeded Home item makes the next seed recreate it; hide it instead.
- In-process caches assume a single backend instance (as designed).
- Phase 08 changes are uncommitted.

---

## Phase 09 — Site Settings & Navigation — Dashboard, Header & Footer

Status: IN PROGRESS — implementation and automated verification reported 2026-12-01; human visual
review and user acceptance pending (see `docs/verification/phase-09/report.md` and
`docs/decisions/0011-*.md`).

Implemented:
- Public header from HEADER navigation: desktop bar, disclosure dropdown for groups ("More ▾"),
  `aria-current` + `primary-500` underline, logo as home link; below `lg` a full-screen drawer.
- Public footer: columns from FOOTER headings, Contact from settings, dark base row with the
  chapter logo (only logo, NC-04) and copyright; empty → base row only; no Privacy/Terms (NC-14).
- Dashboard: "Site details" (`/dashboard/settings/general`) and "Menus"
  (`/dashboard/settings/navigation`), `settings.manage` only; registry-driven form; menu editor with
  Move up/down, hide/show, add/edit dialog, delete confirmation.
- Shared cached public reads (tags + 60 s) for every visitor; `updateTag` after each save
  (ADR 0011 §2–3). shadcn Tabs, Switch, Textarea on Base UI; Sheet `side="full"`.

Tests:
- Frontend: 31 suites / 421 tests (one unidentified one-off failure under load, not reproduced in
  5 reruns); lint, typecheck, build pass.
- Playwright (prod build, dev backend): 15 passed, 9 skipped; Super Admin journey (edit footer link
  → visible on `/`) 2 passed using the existing Super Admin test account; axe 0 violations.

Validation:
- Signed-in `/` ≈ 50–100 ms with shared menus (≈ 1.2 s with token-bearing fetches, rejected).

Human review state: Pending user review (checklist in the report).

Known issues / follow-ups:
- Permission-gated links are not shown in the public header (ADR 0011 §2).
- `E2E_ADMIN_*` unset and no MEMBER-only test account: some browser tests skip.
- Phase 09 changes are uncommitted.

---

## Phases 10–16 — About, Partners, Contact, Applications, Home part 1

Status: IN PROGRESS — implemented and tested 2026-12-26, uncommitted. Decisions: ADR 0012–0018.
Human review state: Pending user review.

Tests (local throwaway databases and a local Supabase stand-in, not the dev project):
- Backend: applications 24/24; contact, foundation, invitations, permissions, email 59/59; admin
  accounts, accounts, members 60/60.
- Frontend: component, page and style tests, lint and production build pass.
- Playwright: about, home, join, contact and partners journeys pass; axe clean. Includes apply →
  approve → invitation → set password → sign in → dashboard refused.

Fixed on the way: the right-hand side panel was 32 px wide (also in the Phase 07 activity log); a
failed simultaneous invitation could have deleted the winner's account (also Phase 06).

Known issue: sign-up still shares one rate limit between all visitors, because Server Actions do not
forward the visitor's address.

---

## Phases 17–40 — Members to Statistics

Status: IN PROGRESS — implemented and tested 2026-12-27, uncommitted. Decisions: ADR 0019–0037.
Human review state: Pending user review. Routes, checklists and test results are in
`docs/verification/phase-NN/report.md`.

| Phases | Built |
|---|---|
| 17–19 | Members: directory, profile, `/me`, administration |
| 20–24 | Events, sign-up, participation |
| 25–27 | Sessions, teams, positions, team and alumni pages, member journey |
| 28–29 | Shared review workflow, achievements, in-app notices |
| 30–32 | Certificates: issue, revoke, verify, PDF with QR code |
| 33–36 | Posts, projects, publications |
| 37–38 | Gallery |
| 39–40 | History timeline, impact numbers |

Known issues and open points:
- Supabase sign-in, invitations and storage are verified against a local stand-in only, including the
  gallery's direct uploads. The dev project could not be reached.
- All ACTIVE members are public in `/members`, including those from the roster. Confirm before launch.
- Position titles and teams are examples (NC-10); certificates have no signatories (Q-07).
- There is no way to cancel an event sign-up: the documents define none.
- Gallery files that were sent but never confirmed stay in the private bucket (ADR 0035 §6).

Before production: run `npm run demo:remove` in `backend` and delete `frontend/public/assets/demo`
(ADR 0022).

---

## Phases 41–46 — Completion, SEO, dark mode, sweep, deployment, handover

Status: IN PROGRESS — implemented 2026-12-27, uncommitted. Decisions: ADR 0038–0042.
Human review state: Pending user review. Routes, checklists and test results are in
`docs/verification/phase-NN/report.md`.

| Phase | Built |
|---|---|
| 41 | Every Home section with a switch, the Overview's four widgets, Dashboard in the Profile menu |
| 42 | Metadata, share pictures, sitemap, structured data, 404 page |
| 43 | Light, dark or as the system |
| 44 | Every page checked for accessibility in both themes, Lighthouse, queries at realistic size |
| 45 | Error reports without personal data, security headers, container, deploy workflow, smoke test |
| 46 | Encrypted backups with a practised restore, file export, guides in `docs/operations/` |

Open, because it needs the chapter:
- Hosts, domain and account owners (NC-16). Nothing is deployed, so staging, a rollback rehearsal, real
  email, real error reports and the backup schedule are untested. The container image was not built.
- A screen-reader check, and a first-time user following `docs/operations/admin-guide.md`.
- MEM-21 (correction requests) and PRIV-06 (deactivation requests) are not built; see
  `docs/verification/phase-46/requirement-coverage.md`.

Example data covers every page. How to replace it: `docs/operations/replace-example-data.md`.
