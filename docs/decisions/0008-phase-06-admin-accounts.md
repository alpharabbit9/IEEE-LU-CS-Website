# 0008 — Phase 06 admin accounts and role assignment

- **Status:** Accepted, 2026-11-27. The user chose how admins are made (§1) when starting Phase 06.
  Items marked *(default)* are implementation choices inside the phase scope, recorded so later
  phases (Applications approval in 14–15, Members in 17) follow them.
- **Scope:** the `/dashboard/settings/admins` page, the `/api/v1/admin/accounts` and
  `/api/v1/admin/content-domains` endpoints, `provisionAccount`, and the role and scope rules.
- **Source:** `plan.md` Phase 06; `prd.md` §3.2–3.4 (ROLE-01/02/03), ADM-01, ADM-03, ADM-04;
  `Architecture.md` §§24–26, 44, 49, 79, 82; `schema.md` §§7–8, 23; `TechStack.md` §§20–22, 27,
  34; ADR 0005 (§4 bootstrap, §5 no bypass, §7 admin-account policy); ADR 0006 (roster accounts,
  Supabase Admin API); ADR 0007 (dashboard shell, Base UI).

## Decisions

### 1. Every account is listed; a Super Admin promotes members from the list (user choice)

The user's words: an admin "can promote a normal member … if they are admin it will show admin,
others will show members". So the page lists **every account** (a live member with a `user_id`),
not only admin accounts:

- Each row shows the account's roles: its admin roles, or **Member** when it holds none.
- A Super Admin gives an existing account an admin role from the list. This is the normal path for
  committee members: they sign up through the roster (ADR 0006), then get a role here. No duplicate
  member record is created.
- **Invite by email** (`provisionAccount`) is for people who have no account and are not going to
  sign up through the roster. Inviting someone who is on the roster would create a second member
  record; the invite form says so. Duplicates are reconciled in the Members admin UI (Phase 18).
- Roster members without an account are not listed: roles are held by an account (`user_roles`
  keys on the auth user id), so there is nothing to assign until they sign up.
- "One admin can promote" is implemented as the **Super Admin**: `prd.md` §3.4 gives *Admin accounts
  & role assignment* to the Super Admin column only, and `AGENTS.md` §10 says an Executive Admin
  cannot manage admins.

### 2. One permission, `admin.manage`, mapped to SUPER_ADMIN only

Seeded by `prisma/seed.ts` (RD-10, ADR 0005 §5): the `admin.manage` permission and one
`role_permissions` row, `SUPER_ADMIN → admin.manage`. Every endpoint below requires it. The
Phase 03 `AdminManagementPolicy` still runs inside the service (defence in depth): changing an
account that holds an admin role needs `SUPER_ADMIN` even if the permission were ever mapped wider.

### 3. Endpoints (RD-12)

| Method and path | Purpose |
|---|---|
| `GET /api/v1/admin/accounts` | Offset-paginated list with total. `search` (name or email, case-insensitive), `role` (`ALL`, `ADMINS`, `MEMBERS`, or one admin role code), `sort` (`newest`, `oldest`, `name_asc`, `name_desc`; ties broken by `id`), `page`, `pageSize` (max 100). |
| `POST /api/v1/admin/accounts` | Invite: `{ fullName, email, roleCode, scopes? }` → `provisionAccount`. 201 with the account. |
| `POST /api/v1/admin/accounts/:memberId/roles` | Assign one admin role: `{ roleCode, scopes? }`. |
| `DELETE /api/v1/admin/accounts/:memberId/roles/:roleCode` | Remove one admin role. |
| `PUT /api/v1/admin/accounts/:memberId/scopes` | Replace a Department Admin's sections: `{ scopes }`. |
| `GET /api/v1/admin/content-domains` | The nine content domains, for the section picker. |

Accounts are addressed by member id; these are admin routes, not public slug reads. Each write
returns the account as it now is, so the page can show the result without a second request.

### 4. Role and scope rules

- Only `DEPARTMENT_ADMIN`, `EXECUTIVE_ADMIN` and `SUPER_ADMIN` are managed here. `MEMBER` is the
  baseline account role and is neither assigned nor removed by these endpoints; removing it would be
  account deactivation, which is out of scope.
- A Department Admin needs at least one section (`422 DEPARTMENT_ADMIN_SCOPE_REQUIRED`). Sections
  are accepted only together with the Department Admin role (`422 SCOPES_REQUIRE_DEPARTMENT_ADMIN`).
  Removing the Department Admin role deletes its sections in the same transaction.
- Unknown section codes: `422 UNKNOWN_CONTENT_DOMAIN`. Assigning a role the account already holds:
  `409 ROLE_ALREADY_ASSIGNED`. Removing a role it does not hold: `404 ROLE_NOT_ASSIGNED`.
- **The last Super Admin cannot be removed** (`422 LAST_SUPER_ADMIN`). Every change that removes
  `SUPER_ADMIN` takes a transaction-scoped Postgres advisory lock (`ieee-lu-cs:super-admin-roles`)
  before counting, so two Super Admins removing each other at the same moment cannot both succeed.
  A Super Admin may remove their own Super Admin role while another one remains.
- Several admin roles on one account are allowed (`schema.md` §8.3); the page shows each one.

### 5. `provisionAccount` *(default)*

`AccountProvisioningService.provisionAccount({ fullName, email, roleCode, scopes, actor })` lives in
`auth/provisioning/` and is the one place a new invited account is made; Phases 14 and 17 reuse it.

1. Refuse early (no Supabase call) when a member already holds the email (`409
   EMAIL_ALREADY_REGISTERED`, with a message pointing at the list), when the role/section rules
   fail, or when a section code is unknown.
2. Supabase Admin `inviteUserByEmail(email, { redirectTo })`. Supabase creates the user and sends
   the invite email. `redirectTo` is `<FRONTEND_ORIGIN>/auth/callback?next=/set-password`.
3. One database transaction: the member (through `MembersService.createMember`, status `ACTIVE`),
   the initial `membership_status_history` row (from NULL to ACTIVE, `changed_by` = the inviting
   Super Admin), the `MEMBER` role, the chosen admin role, its sections, and their audit rows.
4. If the transaction fails, the just-created Supabase user is deleted (compensation). If that
   delete also fails, the error is logged with the auth user id so it can be removed by hand.

Invited accounts get **MEMBER plus the admin role** *(default)*: every existing account holds
MEMBER, and member-level permissions in later phases (own profile, submissions) are mapped to it.
Membership status is **ACTIVE** *(default)*; status never grants access (`schema.md` §2.3).

### 6. `createMember` joins the caller's transaction *(default)*

`MembersService.createMember(input, tx?)` now accepts an optional transaction. Each slug attempt
runs inside a `SAVEPOINT`, and a slug collision rolls back to it and tries the next suffix, so a
collision no longer has to abort the whole transaction. Without `tx` it opens its own, as before.
Uniqueness is still settled by the unique index (ADR 0005 §12). `createMember` also takes an
optional `via` that is written to the `CREATE` audit row (`admin-invite`).

### 7. Supabase invite email *(user setup)*

- Supabase's default invite email links through Supabase and returns the session in the URL
  fragment, which a server-side callback cannot read. The **Invite user** email template must link
  straight to the app instead (the `token_hash` form ADR 0006 §8 prepared):
  `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite&next=/set-password`.
- Supabase's built-in mail service delivers only to members of the Supabase organisation's team and
  only a few emails per hour, until custom SMTP exists (Phase 45). Its refusals are mapped to plain
  language: an address it will not send to → `422 INVITE_NOT_SENT`; its hourly limit → `429
  RATE_LIMITED`; an existing auth user → `409 EMAIL_ALREADY_REGISTERED`; anything else →
  `503 AUTH_PROVIDER_UNAVAILABLE`. When Supabase refuses, it has not created the user, so nothing
  needs compensating and nothing is written to the database.

### 8. Audit

- Role assigned → `ROLE_ASSIGN` on `user_role` (existing shape), removed → `ROLE_REMOVE` with the
  role in `before_data`.
- Sections set, replaced or cleared → `UPDATE` on the new entity type `admin_scopes`, entity id =
  the auth user id, with `before_data.scopes` and `after_data.scopes` as sorted domain codes.
- Invited member → `CREATE` on `member` with `after_data.via = 'admin-invite'`. The email is a
  private column and is never copied into audit data.
- The actor is always the signed-in Super Admin.

### 9. Frontend *(default)*

- Page `app/dashboard/settings/admins/page.tsx`; sidebar item "Admin accounts" with
  `permission: 'admin.manage'` (ADR 0007 §6). The page also refuses (403 page) when the session
  lacks the permission; the API enforces it regardless.
- Components on Base UI (ADR 0007 §1): Dialog, AlertDialog (destructive confirm) and Toast. **No
  `sonner` package**: it is not named in `TechStack.md`, and Base UI's Toast covers the success
  message with the library already approved.
- Select and Checkbox are **native elements** styled to the tokens (shadcn's Native Select
  pattern), not Base UI's custom listbox and checkbox: the option lists are short, and native
  controls give the platform's keyboard, screen-reader and mobile behaviour and work with React
  Hook Form's `register` unchanged. Table and Badge are styled HTML.
- Button gains `ghost` and `destructive` (design.md §9). Destructive is a `danger-500` outline and
  label on `surface-card`, the pair design.md §10 measures at 4.5:1 in both modes; no label colour
  clears 4.5:1 on a solid `danger-500` fill in both modes.
- Dialog widths use the numeric scale (`max-w-128`), because `max-w-lg` resolves to the `lg`
  spacing token (24px) in this theme, the same reason as the auth layout.
- Server state through TanStack Query hooks and the Next proxy; forms with React Hook Form + Zod.
  Error codes map to plain-language messages (ADM-01).

## Consequences

- The PRD Phase 0 gate's "creates a second admin with a restricted role" can be met either by an
  invite or by promoting an existing account. Both are tested; the invite's email round trip needs
  the template change and a deliverable address (§7), which the user sets up.
- Phase 14 (application approval) calls `provisionAccount`'s building blocks with role MEMBER only;
  `createMember(input, tx)` and the status-history write are ready for it.
- Phase 07's audit viewer shows the `admin_scopes` entity type and the `ROLE_REMOVE` rows.
