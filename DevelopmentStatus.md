# Development Status — IEEE CS LU SB Chapter Website

> Last updated: 2026-11-23. `plan.md` is authoritative for phase order, scope, and acceptance criteria. This file is the detailed implementation/progress record. A phase remains **In progress** until the user accepts it; implementation and automated verification evidence do not imply acceptance. `plan.md` and this tracker must always show the same phase status.
>
> Visual review is user-owned. Historical screenshots or screenshot-related notes below are retained only as implementation history; Claude Code must not capture, inspect, compare, or assess screenshots. Current UI review state is recorded separately from automated test status.

## Tracker (must mirror `plan.md` Phase Tracker)

| # | Phase | Status | Progress note |
|---|---|---|---|
| 00 | Project Foundation & Document Reconciliation | In progress | Implementation reported; phase report missing; user acceptance pending |
| 01 | Design System & App Shell | In progress | Implementation and automated verification reported; user visual review/acceptance pending |
| 02 | Database Foundation | In progress | Implementation and automated verification reported; user acceptance pending |
| 03 | Access Control & Auth Backend | In progress | Implementation and automated verification reported 2026-11-23; Supabase signing-key confirmation (NC-06) and user acceptance pending |
| 04 | Auth Frontend & Integration | Not started | Not started |
| 05 | Dashboard Shell & Route Protection | Not started | Not started |
| 06 | Admin Accounts & Role Assignment | Not started | Not started |
| 07 | Audit Log Viewer | Not started | Not started |
| 08 | Site Settings & Navigation — Backend | Not started | Not started |
| 09 | Site Settings & Navigation — Dashboard, Header & Footer | Not started | Not started |
| 10 | About Page | Not started | Not started |
| 11 | Sponsors & Collaborations — Backend & Storage Foundation | Not started | Not started |
| 12 | Sponsors & Collaborations — Frontend | Not started | Not started |
| 13 | Contact Form & Email Service | Not started | Not started |
| 14 | Join Applications — Backend | Not started | Not started |
| 15 | Join Applications — Frontend & Integration | Not started | Not started |
| 16 | Home Page, Part 1 | Not started | Not started |
| 17 | Members — Backend | Not started | Not started |
| 18 | Members — Admin Dashboard UI | Not started | Not started |
| 19 | Members — Public Directory, Profile & /me | Not started | Not started |
| 20 | Events — Backend Core | Not started | Not started |
| 21 | Events — Frontend Core | Not started | Not started |
| 22 | Event Registration — Backend | Not started | Not started |
| 23 | Event Registration — Frontend & Integration | Not started | Not started |
| 24 | Event Participation | Not started | Not started |
| 25 | Organization — Backend | Not started | Not started |
| 26 | Organization — Dashboard UI | Not started | Not started |
| 27 | Organization — Public Pages & Member Journey | Not started | Not started |
| 28 | Moderation & Achievements — Backend | Not started | Not started |
| 29 | Moderation & Achievements — Frontend & Integration | Not started | Not started |
| 30 | Certificates — Backend | Not started | Not started |
| 31 | Certificates — Dashboard UI | Not started | Not started |
| 32 | Certificates — Public Verification & Member Certificates | Not started | Not started |
| 33 | Posts — Backend | Not started | Not started |
| 34 | Posts — Frontend & Integration | Not started | Not started |
| 35 | Projects / Innovations | Not started | Not started |
| 36 | Publications | Not started | Not started |
| 37 | Gallery — Backend | Not started | Not started |
| 38 | Gallery — Frontend & Integration | Not started | Not started |
| 39 | History Timeline | Not started | Not started |
| 40 | Statistics & Impact Numbers | Not started | Not started |
| 41 | Home & Dashboard Overview Completion | Not started | Not started |
| 42 | SEO | Not started | Not started |
| 43 | Dark Mode | Not started | Not started |
| 44 | Accessibility & Performance Sweep | Not started | Not started |
| 45 | Observability & Deployment | Not started | Not started |
| 46 | Backups, Ownership & Handover | Not started | Not started |

---

## Status semantics

- **Not started:** implementation has not begun.
- **In progress:** implementation, automated verification, or user acceptance is still outstanding. This includes code that is implemented and tested but not yet accepted by the user.
- **Complete:** the user has accepted the phase and both progress records have been updated.

`Pending user review`, `Approved by user`, and `Changes requested` describe the separate human visual-review state for UI phases; they do not replace the phase status.

## Phase 00 — Project Foundation & Document Reconciliation

Status: IN PROGRESS — implementation reported complete; automated evidence recorded; completion report missing; user acceptance pending.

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
- No `docs/verification/phase-00/report.md`; Phase 00 cannot be accepted until its report and evidence are assembled.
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
  of Phase 03 (its plan block does not include it); Phase 06 or 14–15.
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
- `backend/ieee_members.json` (untracked, not created by Claude, appears to list people) is not
  git-ignored and fails `prettier --check`; the user decides where it belongs.
- Bootstrap writes no initial membership-status-history row (Phase 06 introduces it).
- Phase 03 changes are uncommitted on `phase/03-access-control-auth` (baseline `a741b0d`).

---

## Phases 04–46

Status: NOT STARTED. Scope, acceptance criteria, and blocking decisions live in `plan.md` §7 per-phase blocks. Do not start without an explicit "Proceed to Phase NN" instruction (AGENTS.md §3).
