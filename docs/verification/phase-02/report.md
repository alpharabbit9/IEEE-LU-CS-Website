# Phase 02 — Database Foundation — Completion Report

Phase: 02 — Database Foundation
Status: COMPLETE (Standard Gate passed; awaiting user acceptance to flip the `plan.md` tracker)
Date: 2026-10-18

## Implemented

- Prisma models for the ten in-scope foundation tables (schema.md §7–8, §23): `Member`,
  `MembershipStatus`, `MembershipStatusHistory`, `Role`, `Permission`, `RolePermission`,
  `UserRole`, `ContentDomain`, `AdminScope`, `AuditLog` — singular PascalCase models mapped to
  plural snake_case tables.
- Conventions per schema.md §4–6, §29–32, §48: UUID PKs via `gen_random_uuid()`, `TIMESTAMPTZ(6)`
  timestamps in UTC, `DATE` for calendar dates, `created_at`/`updated_at`/`deleted_at` on `members`,
  explicit FK delete rules, and the in-scope indexes only.
- Migration `0001_foundation` (generated from an empty baseline with
  `prisma migrate diff --from-empty --to-schema`, applied with `prisma migrate deploy`).
- Deterministic, idempotent seed (`prisma/seed.ts`): 4 roles, 4 membership statuses, 9 content
  domains. No permissions and no role→permission rows (seeded per-phase by RD-10). No members.
- Blocking decisions resolved and recorded in `docs/decisions/0004-phase-02-database-foundation.md`:
  - NC-01: added `email`, `phone`, `student_id` and (added by the user at the gate) `ieee_id` to
    `members` as nullable, private-by-default columns; `email`/`student_id`/`ieee_id` are UNIQUE,
    `phone` is not.
  - NC-02 / RD-04: no RLS, no `users` table; `user_id`, `assigned_by`, `changed_by` and
    `actor_user_id` are plain UUIDs with no cross-DB FK. (Overrides schema.md §49 RLS guidance.)
  - RD-03: migrations land per phase (already approved with the plan); this is migration 0001.

## Files Changed

- `backend/prisma/schema.prisma` — the ten models (was datasource/generator only).
- `backend/prisma/migrations/0001_foundation/migration.sql`, `backend/prisma/migrations/migration_lock.toml` — the foundation migration.
- `backend/prisma/seed.ts` — idempotent reference-data seed + CLI entry.
- `backend/tsconfig.seed.json` — isolated compile for the seed (the generated client is TS; `prisma/` is outside the Nest build).
- `backend/package.json` — `migrate:deploy` and `seed` scripts.
- `backend/test/foundation.e2e-spec.ts` — integration tests (15).
- `backend/jest.config.js` — `testTimeout: 30s` for real-DB latency.
- `backend/.prettierignore`, `backend/eslint.config.mjs`, root `.gitignore` — ignore `dist-seed/` (+ `prisma/migrations` for Prettier).
- `backend/.env.test` — git-ignored; points at the isolated `ieee_lu_cs_test` Neon database.
- `docs/decisions/0004-phase-02-database-foundation.md` — ADR.

## Backend

- Schema, migration and seed only (no module, controller, endpoint or auth logic — out of scope).
- `backend/src/common/database/` unchanged; `PrismaService` now exposes the generated model delegates.

## Frontend

- None (out of scope; must not touch `frontend/**`).

## Integration

- None (no endpoints in this phase).

## Tests

- Full backend suite: **13 suites, 67 tests pass** (was 12/52 at Phase 01; +1 suite / +15 tests).
- `backend/test/foundation.e2e-spec.ts` (runs against the real `ieee_lu_cs_test` Postgres, with a
  hard guard that refuses to run against any other database):
  - migration creates exactly the ten in-scope tables and nothing else;
  - `audit_logs` is append-only (no `updated_at` / `deleted_at`);
  - seed is idempotent (re-run leaves counts at 4/4/9, permissions 0, members 0);
  - seeded role/status/domain codes match the documented sets;
  - unique constraints: role/status/domain `code`, member `slug`, member `user_id`, member `email`
    and `ieee_id` (→ Prisma `P2002`);
  - FK RESTRICT: cannot delete a membership status referenced by a member, nor one referenced only
    by status history (→ `P2003`);
  - FK CASCADE: deleting a role removes its `user_roles` rows (junction rule, schema.md §31);
  - member defaults: `privacy_settings` = `{}`, `user_id`/`deleted_at` null, timestamps set.
- Standard Gate: `lint` PASS, `typecheck` PASS, `build` PASS, `prisma validate` PASS.
- DB checks: migration applies from zero on dev (`neondb`) and test (`ieee_lu_cs_test`);
  `prisma migrate diff --from-config-datasource --to-schema --exit-code` → **0 (no drift)**;
  `prisma migrate status` → "Database schema is up to date!".

## Screenshot Verification

- N/A (no UI). Evidence below replaces it per the phase block.

### Migration / schema evidence

Tables in `public` after migration (dev and test): `admin_scopes`, `audit_logs`, `content_domains`,
`members`, `membership_status_history`, `membership_statuses`, `permissions`, `role_permissions`,
`roles`, `user_roles` (+ `_prisma_migrations`). FK delete rules:

```
admin_scopes.domain_id                     CASCADE
members.membership_status_id               RESTRICT
membership_status_history.from_status_id   RESTRICT
membership_status_history.member_id        RESTRICT
membership_status_history.to_status_id     RESTRICT
role_permissions.permission_id             CASCADE
role_permissions.role_id                   CASCADE
user_roles.role_id                         CASCADE
```

Seed counts (run twice, unchanged): roles 4, membership_statuses 4, content_domains 9,
permissions 0, members 0.

## Requirement Verification

- schema.md §7.1 (`members`) → table matches, with the NC-01 columns added (ADR 0004); `user_id`
  UNIQUE, nullable, no FK; no `position` column.
- schema.md §7.2–7.3 (`membership_statuses`, `membership_status_history`) → lookup + append-only
  history with RESTRICT FKs; `changed_by` a plain UUID.
- schema.md §8.1–8.6 (RBAC) → roles, permissions, role_permissions, user_roles, content_domains,
  admin_scopes; junctions CASCADE; `user_id` columns plain UUIDs.
- schema.md §23 (`audit_logs`) → append-only, polymorphic `entity_id` (text, service-validated),
  the three documented indexes.
- schema.md §29 (indexing) → the in-scope member and audit indexes; `pg_trgm` name-search index is
  deferred to the Members phase (Phase 17), noted below.
- schema.md §31 / §32 → FK delete rules as above; no CHECK constraints apply to the foundation
  tables (the §32 CHECK examples belong to events/sessions/positions/gallery, later phases).
- RD-03, RD-04, RD-10, NC-01, NC-02 → see ADR 0004.

## Issues Found

- Prisma 7 renamed `migrate diff --to-schema-datamodel` to `--to-schema`, and removed
  `migrate diff --from-url` in favour of `--from-config-datasource`. Adjusted the commands.
- `beforeAll` first timed out at Jest's 5 s default against the remote Neon DB.

## Issues Fixed

- Used the Prisma 7 flags; parallelised the seed upserts and set `testTimeout` to 30 s.
- Generated client is TypeScript, so `node` cannot run a seed that imports it directly; added
  `tsconfig.seed.json` to compile the seed (+ client) to a git-ignored `dist-seed/` before running.

## Deviations (documented)

- **Dev DB is Neon, not local Postgres** (ADR 0001 §2 assumed local). The test DB is a separate
  Neon database `ieee_lu_cs_test`, not a Neon branch. Recorded in ADR 0004.
- **Uniqueness is full, not partial.** The gate option described `email`/`student_id`/`ieee_id`
  uniqueness as "partial, ignoring soft-deleted". Prisma cannot express a partial unique index
  without causing migration drift (which would fail this phase's no-drift criterion), so the unique
  indexes are plain — the same as `slug`. Consequence and alternative recorded in ADR 0004.
- **Role-FK delete rule is CASCADE, not RESTRICT.** The phase's testing-task wording said "FK
  RESTRICT prevents deleting a referenced status/role", but schema.md §31 explicitly lists
  `user_roles`/`role_permissions` as CASCADE junctions, and schema.md wins on DB structure. Status
  FKs are RESTRICT (tested); role junctions CASCADE (tested).

## Known Issues / Follow-ups

- **New requirement (out of scope here):** the user asked for an IEEE member roster — a dataset of
  registered global + local IEEE members against which a submitted `ieee_id` is confirmed at account
  creation. Not built in Phase 02 (no table outside scope; no placeholder). Must be designed in the
  account-creation / join-applications phase (Phase 03 bootstrap or Phase 14–15) with its own schema
  addition and ADR. Recorded in ADR 0004.
- `pg_trgm` GIN index on `members.full_name` (schema.md §29) is deferred to Phase 17 (Members
  backend), where name search is introduced.
- `assigned_by` on `user_roles` is nullable to allow the Phase 03 Super Admin bootstrap (no prior
  assigner); revisit if a non-null actor is always available.
- CI (`.github/workflows/ci.yml`) runs a Postgres service container; its `DATABASE_URL` must point at
  that service for `migrate deploy` + tests. Not re-verified here (no CI run in this phase).

## Acceptance Criteria

- Schema matches schema.md §7–8 and §23 plus the NC-01 outcome — **PASS**
- Migration applies from zero — **PASS** (dev + test)
- Seed idempotent — **PASS**
- No table outside scope exists — **PASS** (test asserts exactly ten)
- ADR for NC-01 / NC-02 recorded — **PASS** (ADR 0004)
- Standard Gate (lint, typecheck, test, build, `prisma validate`; no drift) — **PASS**

Overall: **PASS**

## Next Phase

- Phase 03 — Access Control & Auth Backend. Not executed (await "Proceed to Phase 03").
