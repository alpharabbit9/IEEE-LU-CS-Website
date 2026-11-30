# 0006 — Phase 04 auth frontend and roster-gated registration

- **Status:** Accepted, 2026-11-24 — the user asked for roster-gated self-registration when starting
  Phase 04, and answered the blocking questions the same day (sign-up form contents, match rule,
  roster storage, roster file handling). Items marked *(default)* follow the documented default in
  `plan.md` §10 because the user did not choose otherwise.
- **Scope:** how a chapter member creates an account, where the club roster lives, and the session,
  proxy and cookie details of the Phase 04 auth frontend (RD-06).
- **Source:** `plan.md` Phase 04, NC-03, NC-07, NC-08, RD-06; `prd.md` NFR-05, APP-03, Q-03, Q-04;
  `Architecture.md` §11, §24, §51–52; `TechStack.md` §20, §44; `schema.md` §7.1; ADR 0004 (NC-01
  roster follow-up); ADR 0005 (token verification, audit actors).

## Decisions

### 1. NC-07 changed: members create their own account, gated by the club roster

The plan's default was "approval-only accounts via Supabase invite, no self-registration". The user
replaced it: **anyone on the chapter's IEEE member roster may create their own account**. Nobody
else can. Admin-created invites (Phase 06) and approved applications (Phases 14–15) still exist; this
adds a self-service path for people who are already members.

This widens Phase 04 beyond "frontend only": it adds one public backend endpoint, one migration and
one import script. The user authorised the scope change explicitly.

### 2. The roster is stored as member records without an account

The roster is imported into the existing `members` table: one row per roster entry, membership
status `ACTIVE`, `ieee_id` set, `user_id` NULL. `schema.md` §7.1 already allows members without an
account ("imports … may exist before an account"), so no roster table is needed. Registration links
the new Supabase user to that row.

- Import: `npm run roster:import -- <file>` (idempotent; existing IEEE IDs are skipped). It creates
  members through `MembersService.createMember()`, so slug generation and auditing follow the normal
  path. The audit actor is the system source `roster-import` (ADR 0005 §4).
- Roster JSON entries are `{ name, ieeeId, membershipStatus }`. Only `membershipStatus: "member"` is
  known; it maps to `ACTIVE`. Any other value stops the import rather than being guessed.
- IEEE IDs are stored trimmed and lower-cased (`LM62220` and `lm62220` are the same member).
- "Has an account" is derived from `members.user_id IS NOT NULL`, never stored separately.

### 3. Match rule: IEEE ID **and** full name

A sign-up is accepted only when the IEEE ID belongs to a live (not soft-deleted) roster member **and**
the full name matches that member's name. Names are compared after lower-casing, removing dots and
collapsing whitespace, so `Md. Emon Elias` matches `md emon elias`. The roster holds no email, so the
name is the second factor that stops someone claiming an account by guessing IDs (the `lm6xxxx`
IDs are close to sequential).

An unknown ID and a name mismatch return the **same** error (`422 INVALID_IEEE_ID`, "Invalid IEEE
ID…"), so the endpoint does not reveal which IDs exist. `409 ACCOUNT_ALREADY_EXISTS` is returned
only after both ID and name matched.

### 4. Sign-up form and one-step account creation

The user specified the form: full name and IEEE ID (the only fields checked against the roster) plus
the member's other details. Fields: full name, IEEE ID, email, password, student ID, department,
batch and section, all required.

- `POST /api/v1/accounts` (public, rate-limited) verifies the roster match, then creates the user
  through the **Supabase Admin API** with `email_confirm: true`, then links the member, assigns the
  `MEMBER` role and writes the audit rows in **one transaction**. The frontend then signs the user in.
- Ordering and compensation: the Supabase user must exist before the member row can be linked (its
  id is the link). If the transaction fails (a concurrent sign-up claimed the member first, or a
  unique constraint fires), the backend deletes the Supabase user it just created.
- The Admin API needs `SUPABASE_SERVICE_ROLE_KEY` in `backend/.env` (backend only, never the
  browser). This pulls Supabase Admin API use forward from Phase 06.
- The password passes through the backend in memory only: it is never stored, logged or audited, and
  validation errors never echo values.
- **Known limitation:** the email address is not verified at sign-up (no confirmation email is sent).
  Supabase's built-in mail service allows only a few emails per hour, which a meeting full of members
  signing up would exceed. Email verification can be added once custom SMTP exists (Phase 45). The
  roster match remains the gate.
- Supabase's own public sign-up should be turned **off** in the dashboard. Even if it is left on, an
  account created directly with the anon key has no member row, so the backend answers 401 to it.
- Audit: the new user is the actor (self-service). The member `UPDATE` row records the non-private
  fields (department, batch, section) and that the account was linked; email and student ID are
  private columns (ADR 0004) and are named, not copied. The `ROLE_ASSIGN` row records the `MEMBER`
  role with `assigned_by` NULL.

### 5. New column `members.section`

The user asked for "section" on the form. `members` had no such column, so migration
`0002_member_section` adds `section TEXT NULL`. Department, batch and student ID already exist.
`schema.md` is not edited (AGENTS.md §2); this ADR records the addition.

### 6. Roster file kept out of git

`backend/ieee_members.json` holds real names and IEEE IDs. It is untracked and git-ignored; it stays
on the maintainer's disk as the import source. It is still present in commit `005fe37`, which is
already on GitHub (`origin/phase/03-access-control-auth`); the user chose not to rewrite history.

### 7. NC-08 — forgot/reset password included *(default)*

`/forgot-password` sends Supabase's reset email; the link returns to `/auth/callback`, which
establishes the session, and `/set-password` sets the new password. The forgot-password response is
the same whether or not the email has an account.

### 8. RD-06 implementation details

- **Server-side Supabase only.** `@supabase/ssr` runs in Server Actions, route handlers and the Next
  `proxy.ts`; there is no browser Supabase client. Every auth cookie is written `HttpOnly`,
  `SameSite=Lax`, `Path=/`, and `Secure` in production, enforced in one place.
- **Next.js 16 renamed `middleware.ts` to `proxy.ts`.** The plan's `middleware.ts` is implemented as
  `src/proxy.ts`. It refreshes the session and redirects signed-out users away from `/me/**` and
  `/dashboard/**` (UX only; the backend authorises every call).
- **API proxy** `app/api/proxy/[...path]`: only `/api/proxy/v1/**` → `<API_BASE_URL>/api/v1/**`;
  path segments are validated (no `.`/`..`, no encoded separators); the access token from the cookie
  session becomes `Authorization: Bearer`; a browser-sent `Authorization` or `Cookie` header is never
  forwarded, and upstream `Set-Cookie` is never passed back; state-changing methods require
  `Sec-Fetch-Site: same-origin` or a matching `Origin`; 10-second timeout; 1 MB request-body cap.
- **Logout is a Server Action** (POST, with Next's built-in origin check), not a `GET /logout` route
  that any page could trigger with an image tag.
- **Auth callback** accepts a PKCE `code` (reset emails sent by the app) and a `token_hash` of type
  `invite` or `recovery` (the email-template form Supabase documents for server-side apps, which the
  Phase 06 invite emails will need). The `next` parameter is accepted only as a same-origin path.
- **After sign-in** the login action asks the backend for `/me/session`; if the backend answers 401
  (a Supabase user with no member behind it), the user is signed out again with a plain explanation,
  so a session without an application identity never persists.

### 9. Dependencies added

Named in `TechStack.md` or the Phase 04 block: `@supabase/supabase-js` (frontend, and backend for the
Admin API under TechStack's "authentication-related packages" clause), `@supabase/ssr`,
`@tanstack/react-query`, `react-hook-form`, `lucide-react`. Not named: `@hookform/resolvers`, the
standard bridge between React Hook Form and Zod, which TechStack pairs ("React Hook Form + Zod").
The shadcn primitives (Button, Input, Label, Form, Alert) are written by hand on native elements, so
no Radix/Base UI or `class-variance-authority` package is added.

## Consequences

- Later member features see roster members before they have accounts. Whether a member without an
  account appears in the public directory is decided in Phase 19.
- If a roster person was already created another way (for example the bootstrapped Super Admin), the
  import adds a second row for them unless that member already carries their IEEE ID. An admin
  reconciles such duplicates in the members admin UI (Phase 18).
- Requests reach NestJS from the Next server, so the backend rate limiter sees the server's address
  rather than the visitor's. The registration limit is sized for that; forwarding the client address
  to the backend is a deployment concern for Phase 45.
