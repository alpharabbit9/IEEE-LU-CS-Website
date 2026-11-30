# Phase 04 — Auth Frontend & Integration (+ roster-gated sign-up): completion report

```text
Phase:  04 — Auth Frontend & Integration, widened by the user to include roster-gated sign-up
Status: In progress. Implementation and automated verification reported 2026-11-24; signed-in
        journey verified against the real Supabase dev project 2026-11-25.
        Open: dashboard settings the user confirms (redirect URL, public sign-up off), a real
        reset-email round trip, human visual review and user acceptance.
Branch: phase/03-access-control-auth (Phase 04 changes uncommitted; nothing committed or pushed)
```

## Context and scope change

- The user started Phase 04 and asked for an extra rule: **only members on the club roster may
  create an account**, checked by IEEE ID and name. That replaces the plan's NC-07 default
  ("approval-only accounts via invite") and needs backend and database work that the Phase 04 block
  lists under "Must not touch". The user requested it explicitly and answered the blocking questions
  on 2026-11-24; the decisions are recorded in **ADR 0006** before implementation.
- Phases 00–03 are still In progress and unaccepted. Phase 04 builds on Phase 03's JWT validation
  and `/me/session`; nothing here changes their status.

## Implemented

| Requirement | Where | Notes |
|---|---|---|
| Roster stored as member records without an account (ADR 0006 §2) | `backend/src/scripts/import-roster.ts` (`npm run roster:import -- <file>`) | Validates the whole file first; idempotent; ACTIVE status; IEEE IDs normalised; system audit source `roster-import`. **Run against dev 2026-11-25:** 35 created (dev had 0 members), re-run 0 created / 35 present. |
| Roster-gated sign-up `POST /api/v1/accounts` (ADR 0006 §3–4) | `auth/accounts.{controller,service}.ts`, `auth/supabase-admin.service.ts`, `members/member-accounts.service.ts`, `access-control/role-assignment.service.ts` | IEEE ID + normalised full name must match a live roster member; one answer (`422 INVALID_IEEE_ID`) for unknown ID and name mismatch; Supabase Admin API creates a confirmed user; member link + MEMBER role + audit rows in one transaction; compensation deletes the Supabase user if that transaction fails; 10 requests/minute. |
| `members.section` column (ADR 0006 §5) | migration `0002_member_section` | Nullable text. Department, batch, student ID already existed. |
| Roster file out of git (ADR 0006 §6) | `.gitignore`, `backend/.prettierignore`, `git rm --cached` | File stays on disk. Still present in pushed commit `005fe37` (user chose not to rewrite history). |
| Supabase server-side only, HttpOnly cookies (RD-06, NFR-05) | `lib/supabase/server.ts`, `lib/auth/cookie-options.ts` | Every Supabase cookie forced `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production. No browser Supabase client. |
| Session refresh + signed-out redirects for `/me/**`, `/dashboard/**` | `src/proxy.ts` | Next.js 16 renamed `middleware.ts` → `proxy.ts` (ADR 0006 §8). Applies Supabase's no-store headers when cookies change. |
| `/login` (RHF + Zod, loading state, error mapping, safe `next`) | `app/(auth)/login`, `features/auth/{components/login-form,actions/sign-in,error-messages}` | After sign-in the backend's `/me/session` is asked; 401 → signed out again with an explanation. |
| `/register` (user-specified fields) | `app/(auth)/register`, `features/auth/{components/register-form,actions/register}` | Full name, IEEE ID, email, student ID, department, batch, section, password ×2. "Invalid IEEE ID…" alert + field error when the roster does not match. Signs the member in on success. |
| Logout | `features/auth/actions/sign-out.ts` | Server Action (POST), not a GET `/logout` route (ADR 0006 §8). |
| Forgot/reset password (NC-08 default yes) | `app/(auth)/forgot-password`, `app/auth/callback/route.ts`, `app/(auth)/set-password`, `features/auth/actions/password.ts` | Same answer whether or not the address has an account. Callback accepts PKCE `code` and `token_hash` (`invite`, `recovery`). |
| API proxy `app/api/proxy/[...path]` | `lib/api/proxy-handler.ts` + route | `/api/proxy/v1/**` only; segment validation; token from cookie → Bearer; no Cookie/Authorization from the browser; no Set-Cookie back; `Sec-Fetch-Site`/`Origin` check on mutations; 10 s timeout; 1 MB body cap. |
| `lib/api` server + browser clients, TanStack Query provider, `useSession()` | `lib/api/{server-client,browser-client,api-error}.ts`, `components/shared/query-provider.tsx`, `features/auth/hooks/use-session.ts` | Browser 401 → `/login?next=…` (not on auth pages). |
| Header `[Login]` / `[Profile ▾]` with Logout only | `components/navigation/header-auth-control.tsx`, `features/auth/components/profile-menu.tsx`, `components/shared/{site-header,app-shell}.tsx`, `app/layout.tsx` | Menu: Enter/Space/ArrowDown open, arrows/Home/End move, Escape closes and returns focus, Tab and outside click close. Shows "Signed in as …" from `useSession()`. |
| shadcn primitives Button, Input, Label, Form, Alert | `components/ui/{button,input,label,form,alert,text-link}.tsx` | Written by hand on native elements and tokens (no Radix/Base UI/cva). Button variants primary and secondary only (the ones used). |

## Files Changed

- Backend: `.env.example`, `.prettierignore`, `package.json`, `package-lock.json`,
  `prisma/schema.prisma`, `prisma/migrations/0002_member_section/`, `src/access-control/{access-control.module,role-assignment.service}.ts`,
  `src/audit/audit-actions.ts`, `src/auth/{auth.module,accounts.controller,accounts.service,supabase-admin.service}.ts`,
  `src/auth/dto/{create-account,account-created}.dto.ts`, `src/common/config/env.validation{,.spec}.ts`,
  `src/common/errors/{app-exceptions,error-codes}.ts`, `src/members/{members.module,members.service,member-accounts.service,roster-identity,roster-identity.spec}.ts`,
  `src/scripts/import-roster.ts`, `test/{setup-env,accounts.e2e-spec,roster-import.e2e-spec}.ts`, `test/helpers/fake-supabase.ts`.
  Untracked from git: `ieee_members.json`.
- Frontend: `.env.example`, `package.json`, `package-lock.json`, `src/proxy.ts`, `src/app/layout.tsx`,
  `src/app/(auth)/{layout,login/page,register/page,forgot-password/page,set-password/page}.tsx`,
  `src/app/auth/callback/route.ts`, `src/app/api/proxy/[...path]/route.ts`,
  `src/components/{navigation/header-auth-control,shared/query-provider,shared/site-header,shared/app-shell}.tsx`,
  `src/components/ui/*`, `src/features/auth/**`, `src/lib/{env,api/*,auth/*,supabase/server}.ts`, `e2e/auth.spec.ts`,
  updated tests `src/lib/env.test.ts`, `src/lib/api/server-client.test.ts`, `src/components/shared/app-shell.test.tsx`.
- Repository: `.gitignore`, `.github/workflows/ci.yml` (throwaway Supabase values for the frontend
  build's env check), `docs/decisions/0006-*.md`, this report, `plan.md` tracker, `DevelopmentStatus.md`.

## Dependencies added

Backend: `@supabase/supabase-js` 2.119.2. Frontend: `@supabase/supabase-js` 2.119.2, `@supabase/ssr`
0.12.7, `@tanstack/react-query` 5.108.4, `react-hook-form` 7.92.0, `lucide-react` 1.79.0 (all named in
TechStack or the Phase 04 block) and **`@hookform/resolvers` 7.0.9**, which TechStack does not name;
it is the standard React Hook Form ↔ Zod bridge (ADR 0006 §9). Flagged for the user's OK.

## Tests

Backend (Jest + Supertest, real `ieee_lu_cs_test` database, Supabase Auth replaced by a local HTTP
stand-in reached through the real supabase-js client):

- New `test/accounts.e2e-spec.ts` (16): success creates a confirmed user with the service-role key,
  links member fields (email, student ID, department, batch, section), assigns MEMBER with
  `assigned_by` NULL; audit rows UPDATE + ROLE_ASSIGN with the new user as actor and no password or
  private values; the new account gets a working `/me/session`; unknown ID → 422; name mismatch → same
  422; soft-deleted roster member → 422; already linked → 409; email / student ID taken → 409 before
  any Supabase call; Supabase `email_exists` → 409 with no DB change; `weak_password` → 422; Supabase
  down → 503, nothing linked; concurrent claim → 409 and the created Supabase user is deleted; every
  field required; unknown fields rejected without echoing the password; rate limit → 429.
- New `test/roster-import.e2e-spec.ts` (5) and `src/members/roster-identity.spec.ts` (4); extended
  env-validation spec (service-role key required).
- Full suite: **24 suites, 171 tests** (Phase 03: 21 / 145). Three full runs against the remote Neon
  test database: 169/171, then a run in which the database stopped accepting connections ("timeout
  exceeded when trying to connect" across the untouched Phase 02 foundation suite), then **170/171**.
  The single failures moved between suites (accounts, health, authentication — the last two untouched
  by this phase) and were always the first database round trips after a suite boots. Every failing
  suite passes on its own: accounts 16/16 in five runs, health + accounts 18/18 twice, authentication
  24/24 four times in a row. Measured connect + first query to the test database: about 2.7 s, against
  the pool's 5 s connection timeout. Classified as environmental (remote database latency), see Issues.

Frontend:

- Unit/RTL (Jest): 15 suites, 304 tests pass. New: proxy handler (allow-list, traversal, cross-site
  POST blocked, token attached, no cookie/authorization leakage, no Set-Cookie passthrough, 413,
  502/504), safe `next` (open-redirect cases), cookie options, error mapping, login form, register
  form, Profile menu keyboard behaviour; updated shell and env tests.
- Playwright (production build, Edge): 29 passed, 1 skipped. `e2e/auth.spec.ts`: protected-route
  redirects; header Login; wrong credentials against the **real Supabase dev project** → "Email or
  password is incorrect."; open redirect impossible; sign-up with an unknown IEEE ID → "Invalid IEEE
  ID" (real backend + dev DB); reset request answers neutrally and its Supabase PKCE cookie is
  `HttpOnly`, `SameSite=Lax`; forged callback link → explanation; set-password without session;
  proxy 401 / 404 / 403 (cross-site and foreign origin); axe WCAG 2.1 AA on `/login`, `/register`,
  `/forgot-password`, `/set-password` and `/login` with errors (0 violations); card width at 375 and
  1280 px, no horizontal scroll. Existing shell specs still pass with the new header. The signed-in
  journey was skipped in that run (no account yet).
- **Real-project verification, 2026-11-25** (dev servers, real Supabase dev project, dev database):
  the user registered through `/register` with their roster name and IEEE ID → the dev database shows
  1 linked member, 1 MEMBER role, 2 audit rows (so the Supabase Admin API account creation works with
  the real key). Then `e2e/auth.spec.ts` in full: **19 passed, 0 skipped**, including the signed-in
  journey: sign in → every `sb-*` cookie `HttpOnly`, `SameSite=Lax`, `Path=/` → `document.cookie`
  holds no `sb-` cookie → `/api/proxy/v1/me/session` 200 with role MEMBER (a real Supabase token
  verified by the backend, which settles NC-06) → Profile menu opened by keyboard, Log out focused,
  axe 0 violations with the menu open → logout removes the session cookies and the header shows
  Login. This run used the dev server; the `Secure` flag (production only) is unit-tested, not
  observed in a browser.
- Roster import against dev: 35 created; re-run 0 created, 35 present. A read-only Admin API call
  with the key was accepted. The project publishes one signing key, EC P-256 (ES256).
- Lighthouse 13.5 (mobile, Edge, production build): `/login` accessibility **100** (median of 3),
  best practices 100, SEO 100, performance 85 (median). Home `/` (header changed): performance **96**,
  accessibility **100** (median of 3), CLS 0.

Static: backend `tsc`, ESLint, Prettier, `nest build`, `prisma validate` pass; frontend `next typegen`
+ `tsc`, ESLint, Prettier, `next build` pass. Migrations: all three applied to a new empty schema
(`phase04_migrate_check`, dropped afterwards) with no drift; dev and test databases have no drift.
Swagger: `POST /api/v1/accounts` documented (public; 201/400/409/422/429/503; password write-only).

## Human Visual Review

- State: **Pending user review.** No screenshots were taken or assessed by Claude.
- Routes (run `npm run dev` in `frontend/` and `npm run start:dev` in `backend/`):
  `/login`, `/login?registered=1`, `/register`, `/forgot-password`, `/forgot-password?link=expired`,
  `/set-password` (signed out: expired state), `/` header signed out and signed in.
- Checklist:
  1. `/login` default, validation errors (submit empty), invalid credentials alert, loading label
     "Signing in…" with the button disabled.
  2. `/register`: three groups (Club membership / Your details / Password); "Invalid IEEE ID…" alert
     and field error; Batch and Section side by side from 640 px.
  3. Forgot-password success message; set-password form and its expired state.
  4. Header: orange `Login` button on the black bar; signed in: `Profile ▾` outline button, menu
     opened by mouse and by keyboard (Enter, ArrowDown, Escape), "Signed in as …", Log out.
  5. Primitives against `design.md` §9: primary/secondary buttons (hover, active, disabled 40%),
     field outline `border-strong`, focus ring, danger outline + message, alert colours.
  6. 375 / 768 / 1280 px: card full width on mobile, 32rem on desktop, no horizontal scroll.

## Requirement Verification

- **NFR-05** (HttpOnly sessions, CSRF on mutations) → cookie-options test; E2E cookie attributes on
  Supabase's PKCE cookie and on the real session cookies after sign-in; `document.cookie` holds no
  session; proxy CSRF unit + E2E tests; Server Actions use Next's origin check.
- **APP-03** (set-password page for invite/recovery links) → `/auth/callback` (code and token_hash)
  + `/set-password`; forged-link E2E. A real invite/reset email round trip is not yet exercised.
- **NC-07 (changed, ADR 0006)** → accounts suite (roster match, name match, uniqueness, compensation).
- **NC-08** → forgot/reset flow present; neutral answer E2E.
- **RD-06** → proxy unit/E2E tests; signed-in call through the proxy returns the principal; no
  browser Supabase client; tokens never in page JavaScript (`document.cookie` check, signed in).
- **Open redirect impossible** → `safe-next` unit tests + E2E.
- **Lighthouse accessibility ≥ 90 on `/login`** → 100.

## Setup the user must do (blocks the signed-in flow)

Progress 2026-11-25: step 1 done (a read-only Admin API call with the key is accepted; the project
has no auth users yet); step 4 done (35 roster members in dev). Step 6: the project publishes one
signing key, EC P-256 (ES256), which the backend accepts; a real sign-in will confirm tokens use it.
Steps 2, 3 and 5 are in the Supabase dashboard / `.env.local` and not verifiable from here.

1. `backend/.env`: add `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API Keys, the
   service-role / secret key). **The backend no longer starts without it.**
2. Supabase → Authentication → URL Configuration: Site URL `http://localhost:3000`; add
   `http://localhost:3000/auth/callback` to Redirect URLs.
3. Supabase → Authentication → Sign In / Providers: keep Email enabled; turn **off** "Allow new
   users to sign up" (accounts are created only through the roster check).
4. Import the roster into dev: `cd backend; npm run build; npm run roster:import -- ieee_members.json`.
5. Optional: put a dev member's credentials in `frontend/.env.local` as `E2E_MEMBER_EMAIL` /
   `E2E_MEMBER_PASSWORD` to run the signed-in Playwright journey.
6. NC-06 (from Phase 03): confirm the project's current JWT signing key is ECC (P-256) or RSA.

## Issues Found

- **Blocking, fixed:** the auth column rendered 24 px wide — `max-w-lg` resolves to the `lg` spacing
  token (24 px) defined in `theme.css`, not Tailwind's 32rem container. Found by a Playwright
  visibility failure and a DOM measurement; fixed with `max-w-128`; E2E width guard added.
- **Blocking, fixed:** `signInErrorMessage` mapped every 400 to "incorrect password" before checking
  `email_not_confirmed` (unit test).
- **Blocking, fixed:** sign-up compensation did not delete the Supabase user in tests because the
  stand-in lacked `GET /admin/users/:id`, which supabase-js calls before `DELETE`; the stand-in now
  matches Supabase.
- **Relevant, non-blocking:** `/login` Lighthouse performance 85 (mobile, throttled; ~0.5 s total
  blocking time from the form's client JavaScript). Not a Phase 04 criterion; candidate for the
  Phase 44 sweep.
- **Relevant, non-blocking:** the email address is not verified at sign-up (ADR 0006 §4); the backend
  rate limiter sees the Next server's address, not the visitor's (ADR 0006, Consequences; Phase 45).
- **Relevant, non-blocking:** if a roster person already exists as a member without that IEEE ID
  (for example the bootstrapped Super Admin), the import creates a second row (ADR 0006,
  Consequences; reconciled in Phase 18).
- **Relevant, non-blocking:** roster names and IEEE IDs remain in pushed commit `005fe37`.
- **Environment, pre-existing:** integration tests against the remote Neon test database fail
  intermittently when the first connection of a suite is slow or refused (connect ≈ 2.7 s measured,
  pool timeout 5 s; Phase 03 hit the same sensitivity with `maxWait`). No single test fails
  repeatably; the full suite reached 170/171. A local or same-region test database (ADR 0001 assumed
  local PostgreSQL) would remove this. If it recurs on a nearby database, check for transaction or
  connection timeouts in the logs.
- **Environment:** the Playwright-managed Chromium for this Playwright version is not installed;
  runs used `PLAYWRIGHT_CHANNEL=msedge`. Windows prints a harmless libuv assertion after runs.
- **Fixed during verification (logic):** the Profile menu cleared the query cache on logout, which
  could race with the sign-out and trigger a 401 redirect; the query provider is now keyed by the
  signed-in user id instead, so every sign-in, sign-out or user switch starts with an empty cache.

## Issues Fixed

- The three blocking issues above and the logout cache race.

## Acceptance Criteria

- sign-in/out against the Supabase dev project — **PASS** (signed-in journey, 2026-11-25).
- auth cookies HttpOnly; no token in JS-readable storage — **PASS** (session cookies after sign-in,
  PKCE cookie, `document.cookie` check).
- proxy blocks CSRF-style cross-origin mutations — **PASS**.
- open redirect impossible — **PASS**.
- Lighthouse accessibility ≥ 90 on `/login` — **PASS** (100).
- Roster-gated sign-up (user addition) — **PASS**: integration tests, and a real registration
  through the Supabase Admin API with the dev roster.
- Implementation gate: **PASS.** Not exercised: a real reset/invite email round trip (needs email
  delivery), and the `Secure` cookie flag in a browser (production mode only; unit-tested).
- Human visual review: **Pending user review.**

## Next Phase

- Not executed. Phase 05 starts only on the user's instruction.
