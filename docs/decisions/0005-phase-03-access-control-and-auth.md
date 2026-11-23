# 0005 — Phase 03 access control and auth decisions

- **Status:** Accepted, 2026-10-18 (answers given by the user at the Phase 03 blocking gate)
- **Scope:** how Supabase JWTs are verified, which library does it, the API conventions every later
  phase inherits, and how the first Super Admin is created
- **Source:** `plan.md` Phase 03, NC-06, RD-12, RD-13, RD-10; `prd.md` §3.2–3.4 (ROLE-01/02/03),
  §4 URL map, IA-01; `Architecture.md` §20–22, §82; `TechStack.md` §20–22; `schema.md` §8, §23

## Decisions

### 1. NC-06 — verify both signing schemes, selected by the token's `alg` (approved)

The Supabase project may sign access tokens with an asymmetric key (ES256/RS256, published at the
project's JWKS endpoint) or with the legacy shared secret (HS256). Supabase is mid-migration between
the two and a project can issue both during key rotation, so the backend supports **both**, and the
token's own `alg` header selects the path:

| Token `alg` | Key material | Required configuration |
|---|---|---|
| `ES256`, `RS256` | public key from `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`, fetched and cached by `jose` | `SUPABASE_URL` |
| `HS256` | `SUPABASE_JWT_SECRET` | `SUPABASE_JWT_SECRET` |

Guard rails that make "select by `alg`" safe (this is otherwise the classic algorithm-confusion
hole):

- Each path passes an explicit, single-purpose `algorithms` allow-list to `jose.jwtVerify`. A
  JWKS public key can never be used as an HMAC secret and the shared secret can never be used as a
  public key, because the two paths never share key material.
- `alg: none`, and any algorithm outside the table, is rejected before a key is chosen.
- If the token asks for a path that is not configured, the request is rejected (401), never
  silently downgraded to the other path.
- `iss`, `aud` and `exp` are verified on both paths. The issuer defaults to
  `<SUPABASE_URL>/auth/v1` and the audience to `authenticated`; both can be overridden by env for a
  self-hosted project.

**Fail fast:** `SUPABASE_URL` is a **required** environment variable — it locates the JWKS endpoint
and supplies the default issuer, so a backend without it could not authenticate anyone and must not
start. `SUPABASE_JWT_SECRET` is **optional** and only needed while the project still issues HS256
tokens; without it, HS256 tokens are rejected rather than accepted unverified. Every Supabase
project has a URL, so this costs a shared-secret project nothing.

**Any role claim inside the JWT is ignored.** The token establishes only `sub`. Roles, permissions
and scopes are always read from PostgreSQL (`Architecture.md` §20, `plan.md` Phase 03).

### 2. `jose` as the JWT library (approved — a dependency not named in `TechStack.md`)

`AGENTS.md` §14 requires approval for packages outside `TechStack.md`. The user approved **`jose`**
(pinned `6.1.0`, exact). It adds **one** package with **zero** transitive dependencies, is native
ESM (this backend is ESM-only), and covers remote JWKS fetch/cache/rotation and HS256 in one API.
`TechStack.md` §63 already anticipated this: "Add authentication-related packages according to the
final Supabase Auth integration approach."

Backend-only; it is never bundled into the browser.

### 3. RD-12 — API conventions (confirmed as written)

Confirmed for every later phase:

- base path `/api/v1`;
- public reads by **slug**;
- admin reads/writes under `/api/v1/admin/*`;
- self-service under `/api/v1/me/*`;
- stable error codes in the single error envelope;
- admin lists offset-paginated with a total, public/archive lists cursor-paginated.

Phase 03 ships one endpoint under these rules: `GET /api/v1/me/session`.

### 4. RD-13 — Super Admin bootstrap from a pre-created Supabase user id (confirmed)

`npm run bootstrap:super-admin` reads `BOOTSTRAP_SUPER_ADMIN_USER_ID` (a Supabase auth UUID the
user creates by hand in the Supabase dashboard), `BOOTSTRAP_SUPER_ADMIN_NAME` and
`BOOTSTRAP_SUPER_ADMIN_EMAIL`, then creates the member row and the `SUPER_ADMIN` assignment. No
Supabase admin API call until Phase 06 (invites). No admin email is ever hardcoded
(`TechStack.md` rule 9). The script is idempotent: re-running it changes nothing and reports what
already existed.

The script runs the real `MembersService` through a Nest application context, so slug generation and
auditing are the same code paths the application uses.

## Consequential rules recorded here for later phases

These follow from the decisions above and from rules already approved; they are written down so a
later phase does not have to re-derive them.

### 5. No implicit Super Admin permission bypass

Permissions come **only** from `role_permissions` rows. `SUPER_ADMIN` has no hardcoded "allow
everything" branch, because the permission model is data (`schema.md` §8) and a hidden bypass would
not be auditable. Consequence for every later phase: when a phase seeds a permission under RD-10, it
must also seed the `role_permissions` rows for **every** role that `prd.md` §3.4 grants it,
including `SUPER_ADMIN`.

Phase 03 seeds **no** permissions: its only shipped endpoint (`/api/v1/me/session`) needs
authentication, not a permission. The guarded routes that exercise `@RequirePermission` live in
`backend/test/` and are not shipped (`plan.md` Phase 03); their fixture permissions are created by
the tests.

### 6. Domain scoping applies to Department Admin only

`ScopeService` treats `EXECUTIVE_ADMIN` and `SUPER_ADMIN` as chapter-wide and `DEPARTMENT_ADMIN` as
limited to the content domains in `admin_scopes`. This is the `prd.md` §3.4 matrix, where only the
Department Admin column is marked *(if scoped)*. A role with neither an admin role nor a scope is
outside every domain.

### 7. Admin accounts are Super Admin territory

The reusable policy named in `Architecture.md` §82 ("Executive Admin cannot manage Super Admin") is
implemented as the `prd.md` §3.4 row *Admin accounts & role assignment: Super Admin only*: managing
a user who holds **any** admin role requires `SUPER_ADMIN`. The §82 scenario is the specific case
that is tested.

The related rule "the last Super Admin cannot be removed" (`AGENTS.md` §10) is **not** implemented
in Phase 03: no endpoint removes a role yet, so it would be dead code (`AGENTS.md` §5). It belongs
to Phase 06 (Admin Accounts & Role Assignment).

### 8. A valid token without a live member row is not authenticated

Principal resolution requires a `members` row with a matching `user_id` and `deleted_at IS NULL`.
A syntactically valid Supabase token for a user with no member row, or with a soft-deleted one,
yields **401 `UNAUTHENTICATED`**, not 403. There is no application identity to authorize, and
soft-deleting a member therefore revokes access.

### 9. Principal resolution is not cached

The principal is resolved from PostgreSQL on every authenticated request (three indexed queries run
in parallel). At the documented scale (~1,000 users) this is cheap, and a cache would be a second
source of truth for authorization state — role and scope changes must take effect immediately. No
Redis, no in-process TTL cache (`AGENTS.md` §6).

### 10. Error envelope carries an explicit code

`AllExceptionsFilter` previously derived the error `code` from the HTTP status alone, so every 403
was `FORBIDDEN`. Phase 03 needs `INSUFFICIENT_PERMISSION` and `RESOURCE_OUTSIDE_ADMIN_SCOPE` to be
distinguishable (`AGENTS.md` §8). The filter now honours an explicit `code` carried on the thrown
`HttpException`, falling back to the status mapping. The envelope shape is unchanged (ADR 0002).

## Consequences

- `backend/.env` gains `SUPABASE_URL` (required), plus optional `SUPABASE_JWT_SECRET`,
  `SUPABASE_JWT_ISSUER` and `SUPABASE_JWT_AUDIENCE` (default `authenticated`). The backend refuses
  to start without `SUPABASE_URL`. `SUPABASE_JWT_SECRET` is a secret and is never logged or
  committed.
- Integration tests sign their own local tokens (an in-test ES256 key pair and an HS256 secret), so
  no real Supabase project is needed to complete this phase — `plan.md` Phase 03 "Out of scope".
- Later phases that add a guarded endpoint must seed its permission **and** the role mappings.
- The Next.js proxy contract (Phase 04, RD-06) is: `Authorization: Bearer <supabase access token>`
  on every call to `/api/v1/*`; the backend reads nothing else for identity.
