# 0005 — Phase 03 access control and auth decisions

- **Status:** Accepted, 2026-11-23 — approved by the user at the Phase 03 reconciliation gate (the
  user answered "Approve all" to the Stage 1 recommendations D1–D13). One fact is still open and is
  not a decision: which Supabase signing key is *current* has not yet been confirmed in the Supabase
  dashboard (§1).
- **Correction to an earlier version:** a draft of this ADR dated 2026-10-18 was marked "Accepted
  (answers given by the user at the Phase 03 blocking gate)". No such approval was recorded, and on
  2026-11-23 the user confirmed that version was a draft. Its rationale is kept below where it still
  holds; decisions that differ from the draft are marked *(changed from the draft)*.
- **Scope:** how Supabase access tokens are verified, which library does it, the API conventions
  every later phase inherits, how the first Super Admin is created and audited, and the
  authorization rules the Phase 03 guards enforce.
- **Source:** `plan.md` Phase 03, NC-06, RD-10, RD-12, RD-13; `prd.md` §3.2–3.4 (ROLE-01/02/03),
  §4 URL map, IA-01; `Architecture.md` §24–25, §44, §46, §82; `TechStack.md` §20–23, §50;
  `schema.md` §8, §23; `AGENTS.md` §6, §8, §10, §14.

## Decisions

### 1. NC-06 — asymmetric signing keys only *(changed from the draft)*

The backend accepts **only ES256 and RS256** access tokens, verified against the public keys the
project publishes at `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, fetched and cached by `jose`.
The legacy shared-secret scheme (HS256) is **not supported**, and there is no `SUPABASE_JWT_SECRET`
setting. The draft supported both schemes, selected by the token's `alg`.

Why: the project has no users yet, so there is no key-rotation window to cover; the backend holds no
signing secret that could be leaked and used to mint tokens; and one algorithm family removes the
algorithm-confusion surface instead of guarding it.

Guard rails:

- An explicit `algorithms` allow-list is passed to `jwtVerify`, which checks it before resolving
  any key. `alg: none`, HS256 and every other algorithm are rejected with 401.
- `iss` (default `<SUPABASE_URL>/auth/v1`), `aud` (default `authenticated`) and `exp` are verified;
  `sub` must be a UUID.
- **Any role claim inside the JWT is ignored.** The token establishes only `sub`; roles,
  permissions and scopes are always read from PostgreSQL.
- **Fail fast:** `SUPABASE_URL` is required, so a backend that could not authenticate anyone does
  not start. `SUPABASE_JWT_ISSUER` is optional, and an empty value (as `.env.example` ships it) means
  "not set".

Evidence and the open item:

- On 2026-11-23 the project's key endpoint published exactly one key, ES256 (P-256), and the built
  backend fetched and used it (a forged signature with the real key id was rejected with 401, not
  503).
- A key endpoint also lists standby and previously used keys, and never shows a legacy HS256
  secret, so this does **not** prove the ES256 key is the one currently signing tokens.
  **Open:** the user confirms in Supabase Dashboard → Project Settings → JWT Keys that the current
  key is ECC (P-256) or RSA. If it is the legacy HS256 secret, rotate to an asymmetric key there
  (development project, no users); this backend will not accept HS256 tokens.
- The issuer and audience defaults follow Supabase's documented format but have not been checked
  against a real access token; that becomes possible once Phase 04 signs a user in.

### 2. `jose` as the JWT library (approved — a dependency not named in `TechStack.md`)

`AGENTS.md` §14 requires approval for packages outside `TechStack.md`. The user approved **`jose`**
(pinned `6.1.0`, exact). It is one package with no dependencies, native ESM (this backend is
ESM-only), and covers remote key-set fetch, caching and rotation. `TechStack.md` §50 anticipated
"authentication-related packages according to the final Supabase Auth integration approach" and now
lists `jose`. Backend only; never bundled into the browser.

### 3. RD-12 — API conventions (approved, option A)

Confirmed for every later phase:

- base path `/api/v1`;
- public reads by **slug** (certificate verification by code is the documented exception);
- admin reads and writes under `/api/v1/admin/*`, with their own controllers and Admin DTOs;
- self-service under `/api/v1/me/*`, with Self DTOs;
- stable error codes in the single error envelope (ADR 0002);
- admin lists offset-paginated with a total, public and archive lists cursor-paginated.

The route lists in `Architecture.md` §46 and `TechStack.md` §23 are examples; where they differ
(`:id` paths, writes on public resource paths), this convention decides the path shape. Those
documents were not edited.

Phase 03 ships one endpoint under these rules: `GET /api/v1/me/session`.

Contract the Next.js proxy relies on (Phase 04, RD-06): `Authorization: Bearer <Supabase access
token>` on every call to `/api/v1/*`; the backend reads nothing else for identity.

### 4. RD-13 — Super Admin bootstrap (approved, option A) *(changed from the draft)*

`npm run build && npm run bootstrap:super-admin` reads `BOOTSTRAP_SUPER_ADMIN_USER_ID` (the auth
UUID of a user created by hand in the Supabase dashboard), `BOOTSTRAP_SUPER_ADMIN_NAME` and
`BOOTSTRAP_SUPER_ADMIN_EMAIL`. No Supabase admin API call until Phase 06; no admin email is ever
hardcoded (`TechStack.md` rule 9). The script runs the real `MembersService` and `AuditService`.

- **First Super Admin only** *(new)*. If a *different* user already holds `SUPER_ADMIN` the script
  refuses and writes nothing; further Super Admins come only through the audited Phase 06 flow. The
  check runs before anything is written and again inside the role transaction under a
  transaction-scoped Postgres advisory lock (`ieee-lu-cs:bootstrap-super-admin`), so two concurrent
  runs for different users cannot both succeed.
- **Two atomic steps.** The member is created with its `CREATE` audit row in one transaction; the
  role assignment and its `ROLE_ASSIGN` audit row in another. If a run stops between them the
  member holds no role and therefore no access, and re-running finishes the job. Re-running for the
  same user changes nothing. A run that loses the concurrency race may leave a member with no role
  (no access); that is accepted for an operator-only script.
- **Membership status** `ACTIVE`. Status never grants access (`schema.md` §2.3).
- **`user_roles.assigned_by` is NULL:** no administrator assigned this role.
- **Audit actor is the system, not the new admin** *(changed from the draft, which recorded the
  bootstrapped user as having created themself)*:
  - `audit_logs.actor_user_id` is now nullable (migration `0001a_audit_system_actor`). NULL means a
    system operation with no human actor; `after_data.source` names it (`bootstrap-super-admin`).
  - `AuditService` takes `actor: { userId } | { system }`, so a NULL actor can only be written
    deliberately. No stand-in "system user" and no hardcoded UUID.
  - This deviates from `schema.md` §23, where `actor_user_id` is implicitly NOT NULL; the deviation
    is recorded here and `schema.md` was not edited. Phase 07 (audit viewer) must show a NULL actor
    as a system operation.
  - The migration is named `0001a_…` so the numbers `plan.md` already assigns to later phases
    (`0002_settings_navigation`, …) stay valid; it sorts between `0001` and `0002`.
- **Known gap:** the bootstrap writes no initial `membership_status_history` row (its `changed_by`
  is NOT NULL). Initial status history arrives with account provisioning in Phase 06.

## Consequential rules (approved)

### 5. No implicit Super Admin permission bypass

Permissions come **only** from `role_permissions` rows. `SUPER_ADMIN` has no hardcoded "allow
everything" branch, because the permission model is data (`schema.md` §8) and a hidden bypass would
not be auditable. Consequence for every later phase: when a phase seeds a permission under RD-10, it
must also seed the `role_permissions` rows for **every** role that `prd.md` §3.4 grants it,
including `SUPER_ADMIN`.

Phase 03 seeds **no** permissions: its only shipped endpoint (`/api/v1/me/session`) needs
authentication, not a permission. The guarded routes that exercise `@RequirePermission` live in
`backend/test/` and are not shipped; their fixture permissions are created by the tests.

### 6. Domain scoping applies to Department Admin only

`ScopeService` treats `EXECUTIVE_ADMIN` and `SUPER_ADMIN` as chapter-wide and `DEPARTMENT_ADMIN` as
limited to the content domains in `admin_scopes`. This is the `prd.md` §3.4 matrix, where only the
Department Admin column is marked *(if scoped)*. A role with neither an admin role nor a scope is
outside every domain.

### 7. Admin accounts are Super Admin territory

The policy named in `Architecture.md` §82 ("Executive Admin cannot manage Super Admin") is
implemented as the `prd.md` §3.4 row *Admin accounts & role assignment: Super Admin only* and
`AGENTS.md` §10 ("Executive Admin cannot manage admins or Super Admins"): managing a user who holds
**any** admin role requires `SUPER_ADMIN`.

"The last Super Admin cannot be removed" is **not** implemented in Phase 03: no endpoint removes a
role yet, so it would be dead code. It belongs to Phase 06.

### 8. A valid token without a live member row is not authenticated

Principal resolution requires a `members` row with a matching `user_id` and `deleted_at IS NULL`.
A valid Supabase token for a user with no member row, or with a soft-deleted one, gets
**401 `UNAUTHENTICATED`**, not 403. There is no application identity to authorize, and
soft-deleting a member therefore revokes access. Membership status (ALUMNI, INACTIVE, …) does not
affect authentication or authorization.

### 9. Principal resolution is not cached

The principal is resolved from PostgreSQL on every authenticated request (three indexed queries run
in parallel). At the documented scale (~1,000 users) this is cheap, and a cache would be a second
source of truth for authorization state: role and scope changes must take effect on the next
request. No Redis, no in-process TTL cache (`AGENTS.md` §6).

### 10. The error envelope carries an explicit code

`AllExceptionsFilter` honours a known `code` carried on a thrown `HttpException` (for example
`INSUFFICIENT_PERMISSION` or `RESOURCE_OUTSIDE_ADMIN_SCOPE` rather than the generic `FORBIDDEN`),
and falls back to the status mapping for unknown codes. The envelope shape is unchanged (ADR 0002).

### 11. A key-set outage is 503, not 401 *(new)*

If the project's public keys cannot be loaded (timeout, refused connection, non-200 response or
malformed key set), the request fails with **503 `AUTH_PROVIDER_UNAVAILABLE`** and the reason is
logged. A 401 would tell the frontend the session is invalid and sign the user out, when the token
may be fine. "No key matches this token's key id" is still a token problem and stays 401. Token
problems such as `alg: none` are rejected with 401 without consulting the provider.

### 12. Slug immutability is enforced in the service *(new)*

`MembersService.createMember` is the only code that writes `members.slug`. Phase 03 has no update
path; the phase that adds one (Phase 17) must leave `slug` out of its update DTOs. No database
trigger is added. Collisions are settled by the unique index, not by a prior lookup, so concurrent
creates with the same name get distinct suffixes.

## Consequences

- `backend/.env` needs `SUPABASE_URL` (required). `SUPABASE_JWT_ISSUER` is optional,
  `SUPABASE_JWT_AUDIENCE` defaults to `authenticated`, and the three `BOOTSTRAP_SUPER_ADMIN_*`
  values are read only by the bootstrap script. There is no shared-secret variable.
- Integration tests sign their own ES256 tokens and serve their own key set over HTTP, so no real
  Supabase project is needed to verify this phase (`plan.md` Phase 03, "Out of scope").
- Later phases that add a guarded endpoint seed its permission **and** the role mappings (§5).
- Implementation notes (fixes made while verifying, not user decisions):
  - Under `@prisma/adapter-pg`, a unique violation reports its constraint in
    `meta.driverAdapterError.cause.constraint`, not `meta.target`; slug-collision detection reads
    both.
  - `PrismaService` sets `transactionOptions.maxWait` to the 5 s connection timeout. Prisma's 2 s
    default is shorter than a cold TLS connection to the remote database (measured 2.1–3.1 s), so
    concurrent transactions failed before their connection was ready.
  - Jest runs test files one at a time (`maxWorkers: 1`), because the integration suites share one
    test database and truncate its tables.
