# 0004 — Phase 02 database foundation decisions

- **Status:** Accepted, 2026-10-18 (answers given by the user at the Phase 02 blocking gate)
- **Scope:** the `members` private fields, the auth↔DB boundary, migration numbering, and the dev/test database environment for the identity, membership, RBAC and audit tables
- **Source:** `plan.md` Phase 02, NC-01, NC-02, RD-03, RD-04; `schema.md` §7–8, §23, §29–32, §48, §49; Architecture §91 (change protocol)

## Decisions

### 1. NC-01 — add private contact/identity fields to `members` (approved, expanded)

`schema.md` §7.1 does not list `email`, `phone` or `student_id`, but the PRD needs them
(EVT-15, PRIV-02/04, APP-01/03). Per the Architecture §91 change protocol the user approved
adding them. During the gate the user added a fourth field, **`ieee_id`** (the IEEE membership
number), for both local and global members.

Columns added to `members` (all **nullable**, all **private-by-default** — never selected into a
public DTO, never merely hidden with CSS; AGENTS.md §10):

| Column | Type | Constraint | Notes |
|---|---|---|---|
| `email` | `VARCHAR` NULL | UNIQUE | Normalised (trim/lowercase) in the service layer in a later phase |
| `phone` | `VARCHAR` NULL | — | No uniqueness |
| `student_id` | `VARCHAR` NULL | UNIQUE | University student identifier |
| `ieee_id` | `VARCHAR` NULL | UNIQUE | IEEE membership number; applies to local and global members |

**Nullable, not required.** `members` holds APPLICANT rows, imported/alumni records, and local
chapter members who may not hold a paid IEEE membership — a hard `NOT NULL` would block those rows
and conflict with the no-fake-data rule. The fields are filled in as the data becomes known.

**Full UNIQUE, not partial.** The gate options described the uniqueness as "partial, ignoring
soft-deleted rows" (`WHERE deleted_at IS NULL`). Prisma cannot express a partial/filtered unique
index in `schema.prisma`; adding one only through raw migration SQL makes every later
`prisma migrate diff` / `prisma migrate dev` report drift, which would fail this phase's acceptance
criterion "`prisma migrate diff` shows no drift". The uniqueness is therefore a plain unique index,
exactly as `slug` already works. Consequence: a soft-deleted member keeps its `email` / `student_id`
/ `ieee_id`, so a returning person is handled as a **restore of the existing record**, not a new row
(consistent with `schema.md` §2.7 "historical records should not be destroyed"; member merge stays a
backlog item, NC-14). This was flagged to the user. If service-layer-only dedup is preferred later,
dropping the unique index is a one-line migration.

### 2. NC-02 / RD-04 — auth↔DB boundary (confirmed)

Confirmed as written in RD-04:

- **No Supabase RLS.** This overrides the *guidance* in `schema.md` §49 ("RLS should complement
  application authorization"). NestJS is the single authorization authority (`schema.md` §2.9,
  Architecture §90). Recorded here as the Architecture §91 deviation.
- **No `users` table** in PostgreSQL. Supabase Auth and Neon are separate databases.
- The Supabase auth user id is stored as a **plain `UUID` with no cross-database foreign key** in:
  `members.user_id` (UNIQUE, NULL), `user_roles.user_id`, `admin_scopes.user_id`,
  `user_roles.assigned_by`, `membership_status_history.changed_by`, and `audit_logs.actor_user_id`.
  Referential integrity for these ids lives in the service layer, not the database.

### 3. RD-03 — migration numbering (already approved; restated)

Migrations land with the first phase that uses each table (approved with the plan). Phase 02 creates
migration `0001_foundation` containing exactly the ten in-scope tables. No table outside Phase 02
scope is created.

### 4. Database environment (recorded deviation from ADR 0001 §2)

ADR 0001 §2 assumed a locally installed PostgreSQL for dev and test. In practice `backend/.env`
now points `DATABASE_URL` at a **Neon** database (`neondb`), used for runtime and migrations. This
ADR records that the dev database is Neon, not local Postgres.

- **Test database:** a separate Neon database **`ieee_lu_cs_test`** on the same project/branch
  (created with `CREATE DATABASE`; the role has `rolcreatedb`). The Phase 01 report's prerequisite
  note mentioned a Neon *branch*; a separate database gives the same data isolation for tests with no
  Neon console/API step, so a branch was not used. `backend/.env.test` (git-ignored) points at it and
  wins over `.env` when `NODE_ENV=test`.
- **Migration generation without a shadow database.** The migration SQL is generated with
  `prisma migrate diff --from-empty --to-schema-datamodel`, which needs no shadow DB, and applied with
  `prisma migrate deploy`. This avoids Neon's shadow-database friction (the role would otherwise need
  to create/drop a shadow DB on every `migrate dev`).

## Out of scope / future work (new requirement raised at the gate)

The user described an **IEEE member roster**: a dataset of currently registered global + local IEEE
members, against which a submitted `ieee_id` is checked for confirmation when an account/application
is created. This is a genuine new requirement, but it is **not** Phase 02 scope — Phase 02's
acceptance criteria forbid creating any table outside its ten models, and a roster table with no
consumer would be a placeholder (AGENTS.md §5, RD-11). It must be designed in the phase that owns
account creation / join applications (Phase 03 auth bootstrap or Phase 14–15 applications), with its
own schema addition and ADR. Recorded here and in the Phase 02 completion report so it is not lost.

## Consequences

- `members` carries four nullable private columns; public DTOs (built in later phases) must exclude
  them by explicit field selection, and the backend test baseline asserts their absence.
- Deleting (soft) a member does not free its `email` / `student_id` / `ieee_id` for reuse by a new
  row; returning people are restored.
- All auth-user references are unenforced at the DB level by design; tests and services must not
  assume a FK exists.
- Integration tests require the Neon `ieee_lu_cs_test` database to be reachable and migrated.
