# Phase 03 — Access Control & Auth Backend: completion report

```text
Phase:  03 — Access Control & Auth Backend
Status: In progress. Implementation and automated verification reported 2026-11-23.
        Open: Supabase signing-key confirmation (NC-06, user, dashboard) and user acceptance.
Branch: phase/03-access-control-auth (baseline commit a741b0d; Phase 03 changes uncommitted)
```

## Context and limitations on predecessors

- This phase reconciled an **existing, unreviewed Phase 03 draft** (written 2026-10-18) instead of
  building from scratch. Useful code was kept; defects were fixed; tests were added.
- Phases 00–02 are still **In progress, not accepted**. The user explicitly authorised continuing
  Phase 03 on top of them (2026-11-23). Nothing here changes their status or claims their
  acceptance criteria passed. Phase 03 depends on the Phase 02 tables.
- Decisions D1–D13 were approved by the user on 2026-11-23 and are recorded in ADR 0005, whose
  earlier "Accepted" status was incorrect and has been corrected there.

## Implemented

| Requirement (plan.md Phase 03) | Where | State |
|---|---|---|
| Global `JwtAuthGuard` with `@Public()` opt-out | `auth/jwt-auth.guard.ts`, `app.module.ts` (throttle → authenticate → authorize) | Kept from draft |
| Supabase JWT verification: signature, issuer, audience, expiry; asymmetric keys only | `auth/jwt-verifier.service.ts` | Reworked: HS256 path removed; key-set outage → 503 |
| Principal from the database (`sub` → member → roles → permissions → scopes); JWT role claims ignored | `auth/principal.service.ts` | Kept from draft |
| `@RequirePermission()` + `PermissionsGuard`, no Super Admin bypass | `access-control/permissions.guard.ts` | Kept from draft |
| `ScopeService` (Department Admin domains) | `access-control/scope.service.ts` | Kept from draft |
| Policy: only Super Admin manages admin accounts | `access-control/admin-management.policy.ts` | Kept from draft |
| Error codes `UNAUTHENTICATED`, `INSUFFICIENT_PERMISSION`, `RESOURCE_OUTSIDE_ADMIN_SCOPE`, plus `AUTH_PROVIDER_UNAVAILABLE` | `common/errors/*`, `common/filters/all-exceptions.filter.ts` | Kept; one code added |
| `AuditService.record()`: append-only, transaction-capable, explicit user-or-system actor | `audit/audit.service.ts`, `audit/audit-actions.ts` | Reworked for the system actor |
| `MembersService.createMember()` with IA-01 slugs | `members/members.service.ts`, `members/slug.ts` | Fixed: collision detection under the Prisma driver adapter |
| `GET /api/v1/me/session` → `SessionDto` (no private fields) | `auth/me-session.controller.ts`, `auth/dto/session.dto.ts` | Kept from draft |
| `bootstrap:super-admin` from env, first Super Admin only | `src/scripts/bootstrap-super-admin.ts` | Reworked: guard + advisory lock, system actor, `assigned_by` NULL |
| Swagger bearer-auth documentation | `app.setup.ts`, `@ApiBearerAuth()` | Kept; verified |
| Proxy contract (`Authorization: Bearer`) documented | ADR 0005 §3 | Done |
| Schema: `audit_logs.actor_user_id` nullable (system actor) | `prisma/schema.prisma`, migration `0001a_audit_system_actor` | New (approved, D7) |

Not in scope and not built: login UI, Supabase admin API / invites, admin CRUD endpoints, permission
seeds (RD-10: Phase 03 ships no permission-guarded endpoint), the IEEE member roster.

## Files changed (since baseline `a741b0d`)

- **Backend source:** `auth/jwt-verifier.service.ts`, `auth/principal.ts`*, `auth/principal.service.ts`*,
  `auth/dto/session.dto.ts`†, `audit/audit.service.ts`, `audit/audit-actions.ts`,
  `members/members.service.ts`, `scripts/bootstrap-super-admin.ts`, `common/errors/error-codes.ts`,
  `common/errors/app-exceptions.ts`, `common/config/env.validation.ts`,
  `common/database/prisma.service.ts`, `common/filters/all-exceptions.filter.ts`†, `app.module.ts`*.
  (* comment citation fix only, † formatting only)
- **Schema:** `prisma/schema.prisma`, new `prisma/migrations/0001a_audit_system_actor/migration.sql`.
- **Tests (new):** `test/authentication.e2e-spec.ts`, `test/auth-provider-outage.e2e-spec.ts`,
  `test/authorization.e2e-spec.ts`, `test/members.e2e-spec.ts`, `test/audit.e2e-spec.ts`,
  `test/bootstrap-super-admin.e2e-spec.ts`, `src/members/slug.spec.ts`,
  `src/access-control/role-codes.spec.ts`.
- **Tests (changed):** `src/common/config/env.validation.spec.ts`,
  `src/common/filters/all-exceptions.filter.spec.ts`, `test/helpers/jwks-server.ts`,
  `test/helpers/token-factory.ts`, `test/setup-env.ts`, `jest.config.js`.
- **Config:** `backend/.env.example`. Local only, git-ignored: `backend/.env` (`SUPABASE_URL` and a
  corrected comment), `frontend/.env.local` (Supabase URL and publishable key for Phase 04).
- **Docs:** `docs/decisions/0005-phase-03-access-control-and-auth.md`, `plan.md` (tracker; Phase 03
  script path), `PhaseContextMap.md` (Phase 03 row: dropped Architecture §78, which covers chapter
  sessions), `TechStack.md` §50 (`jose`), `DevelopmentStatus.md`, this report.
- **Databases:** migration `0001a_audit_system_actor` applied to the dev database (`neondb`) and the
  test database (`ieee_lu_cs_test`).

## Backend

- Verification accepts only ES256/RS256 against `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`;
  `alg` allow-list enforced before any key lookup; `sub` must be a UUID; no shared secret exists.
- Key-set outages (timeout, refused connection, non-200, malformed set) return
  503 `AUTH_PROVIDER_UNAVAILABLE` and are logged; token problems stay 401.
- The audit actor is `{ userId }` or `{ system }`; a system entry writes `actor_user_id = NULL` and
  `after_data.source`.
- Bootstrap refuses a second, different Super Admin (checked before writing and again under a
  transaction-scoped advisory lock), audits as `bootstrap-super-admin`, sets `ACTIVE` and leaves
  `assigned_by` NULL.

## Frontend

- None (backend-only phase). `frontend/**` source untouched; only the local, git-ignored
  `frontend/.env.local` received Supabase values for Phase 04, at the user's request.

## Integration

- Contract for the Phase 04 proxy (RD-06): `Authorization: Bearer <Supabase access token>` on every
  call to `/api/v1/*` (ADR 0005 §3).
- Configuration smoke check against the real configuration (see Evidence §4): the backend starts
  with the real `SUPABASE_URL`, fetches the project's real key set and rejects forged tokens.

## Tests

### Defects found by the new tests and fixed

| Defect | Evidence | Fix (attempts) |
|---|---|---|
| Slug collisions were not recognised under `@prisma/adapter-pg`: a second "Ada Lovelace" failed with P2002 instead of getting `ada-lovelace-2` (IA-01) | `members.e2e-spec.ts` collision test failed: "Unique constraint failed on the constraint: `members_slug_key`" | `isSlugConflict` also reads `meta.driverAdapterError.cause.constraint` (1) |
| The bootstrap test suite could not load: static `AppModule` import tripped an ESM/CJS import cycle in `@nestjs/throttler` | Jest: "Cannot require() ES Module … in a cycle" | `main()` imports `AppModule` lazily (1) |
| Concurrent transactions failed with "Unable to start a transaction in the given time" | 5-way concurrent create failed; diagnostics: cold connections to the remote DB take 2.2–3.5 s and transactions on new connections started after 3.5–3.9 s, against Prisma's 2 s default `maxWait` | `PrismaService` `transactionOptions.maxWait` = connection timeout + 5 s margin (2: a first attempt at exactly the 5 s connection timeout still failed once in the full suite) |
| `.env.example` broke startup: empty `SUPABASE_JWT_SECRET=` / `SUPABASE_JWT_ISSUER=` failed validation | Built validator rejected them (Stage 1) | Secret removed (D1); empty issuer treated as unset; test copies `.env.example` (1) |
| Draft code failed lint/format | ESLint: unused `_omitted` in `env.validation.spec.ts`; Prettier: 2 draft files | Fixed (1) |

### Coverage by acceptance criterion and testing task

| Phase 03 testing task / criterion | Test(s) | Result |
|---|---|---|
| Missing / invalid / expired token → 401 | `authentication.e2e-spec.ts` (missing header, non-Bearer, malformed, wrong key, unknown kid, foreign issuer, wrong audience, no `sub`, non-UUID `sub`, `alg: none`, HS256, HS512, expired with refresh message) | Pass |
| Valid asymmetric token | `authentication.e2e-spec.ts` | Pass |
| Key-set retrieval failure | `auth-provider-outage.e2e-spec.ts` (HTTP 500 → 503; unreachable → 503; forged token still 401 without a key fetch) | Pass |
| Key set cached | `authentication.e2e-spec.ts` | Pass |
| Missing required configuration | `env.validation.spec.ts` (no `SUPABASE_URL` fails; `.env.example` copy starts) | Pass |
| Member blocked from a guarded route ("Member cannot access dashboard") | `authorization.e2e-spec.ts` | Pass |
| Department Admin allowed in scope, denied outside ("cannot access outside scope") | `authorization.e2e-spec.ts` | Pass |
| Executive Admin cannot manage Super Admin (or any admin) | `authorization.e2e-spec.ts` | Pass |
| Super Admin allowed ("Super Admin can manage roles"); no implicit bypass | `authorization.e2e-spec.ts` | Pass |
| JWT role claim ignored; principal from DB; no cache | `authentication.e2e-spec.ts` | Pass |
| Missing / soft-deleted member → 401; ALUMNI / INACTIVE still authenticate | `authentication.e2e-spec.ts` | Pass |
| `SessionDto` exposes no private fields (raw body) | `authentication.e2e-spec.ts` | Pass |
| Slug uniqueness / suffix / immutability (IA-01) | `members.e2e-spec.ts` (sequential and 5-way concurrent), `slug.spec.ts` | Pass |
| Audit rows appended, not modifiable through the service API | `audit.e2e-spec.ts` (row, rollback leaves none, system actor, only `record`), `members.e2e-spec.ts` (CREATE row, member rolled back with its audit) | Pass |
| Bootstrap idempotent; different user refused; concurrent runs; system actor | `bootstrap-super-admin.e2e-spec.ts` | Pass |
| Error codes carried through the envelope | `all-exceptions.filter.spec.ts` | Pass |
| Role codes match the seed | `role-codes.spec.ts` | Pass |
| Swagger documents `/me/session` with bearer auth | `authentication.e2e-spec.ts`, smoke check | Pass |
| No authorization decision depends on the frontend | Backend-only phase; guards are global server-side | Pass |

### Final automated results (phase gate, 2026-11-23)

| Check | Command (in `backend/`) | Result |
|---|---|---|
| Full backend suite (required: shared guards, filter and `PrismaService` changed) | `npm test` | **21/21 suites, 145/145 tests passed**, exit 0, 288 s |
| Typecheck | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| Lint | `npx eslint .` | exit 0 |
| Format | `npx prettier --check . '!ieee_members.json'` | all files formatted (see Issues Found #3) |
| Build | `npm run build` | exit 0 |
| Schema | `npx prisma validate` | valid |
| Migration from empty + drift | see Evidence §3 | pass, no drift |

One whitespace-only Prettier fix to `members.service.ts` was made while the final suite was running;
lint and format were re-checked afterwards.

## Human Visual Review

- State: N/A (backend-only phase). Optional: view Swagger at `http://localhost:4000/api/docs`
  after `npm run start:dev`; the JSON document was verified automatically.

## Requirement Verification

- ROLE-01 → permissions checked server-side by the global guards: Member 403, permission checked
  before scope, no Super Admin bypass (`authorization.e2e-spec.ts`).
- ROLE-02 → scopes read from `admin_scopes`, Department Admin limited to them
  (`authorization.e2e-spec.ts`, `authentication.e2e-spec.ts`).
- ROLE-03 → `AuditService` append-only and transactional; member creation and role assignment
  audited (`audit.e2e-spec.ts`, `members.e2e-spec.ts`, `bootstrap-super-admin.e2e-spec.ts`).
- IA-01 → unique, name-derived, suffixed, never changed after issue (`members.e2e-spec.ts`,
  `slug.spec.ts`).
- NC-06 → asymmetric-only verification tested end to end with local keys; real key endpoint fetched
  by the built backend. **Current signing key not yet confirmed in the dashboard.**
- RD-12 → `GET /api/v1/me/session` under `/me/*`; Swagger verified.
- RD-13 → bootstrap from a pre-created user id; no Supabase admin call; no hardcoded email.

## Issues Found (open)

1. **NC-06 current key unconfirmed.** Supabase Dashboard → Project Settings → JWT Keys must show an
   ECC (P-256) or RSA current key. If it shows the legacy HS256 secret, rotate to an asymmetric key;
   this backend rejects HS256 tokens.
2. **Issuer/audience unverified against a real token** (possible once Phase 04 signs a user in).
3. **`backend/ieee_members.json`** (untracked, 3.5 KB, created 2026-11-23 22:05, not by Claude)
   appears to be a list of people. It is not used by any code and is not git-ignored, so it would be
   picked up by a careless `git add`. It also makes `prettier --check .` (part of `npm run lint`)
   fail. It was not read, formatted, moved or staged. The user decides where it belongs.
4. **Bootstrap writes no initial membership-status-history row** (its `changed_by` is NOT NULL);
   initial status history arrives with Phase 06 provisioning (ADR 0005 §4).
5. A bootstrap run that loses a concurrency race may leave a member with no role (no access);
   accepted for an operator-only script (ADR 0005 §4).
6. Bearer-scheme parsing is case-sensitive (`Bearer` only). The Phase 04 proxy sends `Bearer`.
   Non-blocking.
7. CI has not been run (nothing pushed). CI applies both migrations to its own PostgreSQL service;
   Jest now runs files serially (`maxWorkers: 1`), which lengthens CI.
8. Shared Phase 00 files changed: `prisma.service.ts` (transaction wait), `all-exceptions.filter.ts`
   (explicit codes, from the draft), `jest.config.js`. The full backend suite was re-run.

## Issues Fixed

- All defects in the "Defects found and fixed" table above; ADR 0005 status and citations;
  `PhaseContextMap.md` Phase 03 row; `plan.md` script path; wrong section citations in code
  comments; the overstated local `.env` comment about the signing key.

## Acceptance Criteria

- Implementation gate: **PASS** (all Phase 03 testing tasks and acceptance criteria verified by
  automated tests; full suite 145/145). Not yet verified: the current Supabase signing key (user,
  dashboard) and issuer/audience against a real token (Phase 04).
- Human visual review: N/A.
- Phase status: **In progress** until the user confirms the signing key and accepts the phase.

## Manual steps for the user

1. Supabase Dashboard → Project Settings → JWT Keys: confirm the **current** key is ECC (P-256) or
   RSA. Do not paste any secret into chat.
2. When you want the first Super Admin: create the user in Supabase → Authentication → Users, put
   its UUID, name and email into `BOOTSTRAP_SUPER_ADMIN_USER_ID`, `BOOTSTRAP_SUPER_ADMIN_NAME` and
   `BOOTSTRAP_SUPER_ADMIN_EMAIL` in `backend/.env`, then run `npm run build` and
   `npm run bootstrap:super-admin` in `backend/`. Re-running is safe.
3. Decide what to do with `backend/ieee_members.json` before any commit (move it out of the
   repository or git-ignore it).

## Evidence (reproducible)

All commands run from `backend/` unless stated.

1. **Focused tests** (during implementation):
   `npm test -- src/members/slug.spec.ts src/access-control/role-codes.spec.ts src/common/config/env.validation.spec.ts src/common/filters/all-exceptions.filter.spec.ts test/authentication.e2e-spec.ts test/auth-provider-outage.e2e-spec.ts test/authorization.e2e-spec.ts test/members.e2e-spec.ts test/audit.e2e-spec.ts test/bootstrap-super-admin.e2e-spec.ts`
   → first run: 86 passed, 2 failed, 1 suite failed to load (the three defects above). After the
   fixes, `test/members.e2e-spec.ts` passed 6/6 three times in a row and the bootstrap suite 6/6.
2. **Full suite, first run** (`npm test`): 21 suites, 145 tests: 144 passed, 1 failed (the
   concurrent-create test, fixed by the second `maxWait` attempt).
3. **Migrations:** `prisma migrate deploy` on test and dev; `prisma migrate diff
   --from-config-datasource --to-schema prisma/schema.prisma --exit-code` → "No difference detected"
   on both. **From empty:** both migrations applied to a new empty schema
   (`phase03_migrate_check`) in the test database, no drift, `actor_user_id` nullable, schema
   dropped afterwards. Seed is unchanged; its idempotency test in `foundation.e2e-spec.ts` is part
   of the full suite.
4. **Configuration smoke check** (built app, real `backend/.env`, ephemeral port):
   `GET /api/v1/health` → 200; `GET /api/docs-json` → bearer scheme present and `/api/v1/me/session`
   documented; `/me/session` without a token → 401; ES256 token with the project's **real** key id
   but a forged signature → 401 (the real key set was fetched; one ES256/EC key); unknown key id →
   401.
5. **Static checks:** `npx tsc --noEmit -p tsconfig.json` → exit 0; `npx eslint .` → exit 0;
   `npx prettier --check . '!ieee_members.json'` → all files formatted; `npm run build` → exit 0;
   `npx prisma validate` → valid.

## Next Phase

- Not executed. Phase 04 starts only on the user's instruction.
