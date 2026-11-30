# Phase 05 — Dashboard Shell & Route Protection: completion report

```text
Phase:  05 — Dashboard Shell & Route Protection
Status: In progress. Implementation and automated verification reported 2026-11-25.
        Open: the Member → 403 browser test (no MEMBER-only dev account exists since the user's
        account was promoted, ADR 0007 §7), human visual review and user acceptance.
Branch: phase/03-access-control-auth (Phase 04 and 05 changes uncommitted; nothing committed or pushed)
```

## Context

- The user started Phase 05 on 2026-11-25 and answered the two blocking questions the same day:
  shadcn components build on **Base UI**, and the user's **own account** becomes the dev
  database's first Super Admin. Both are recorded in **ADR 0007** with the phase's other
  implementation choices, before implementation.
- Phases 00–04 are still In progress and unaccepted. Phase 05 consumes Phase 04's session
  (`lib/auth/session.ts`, `lib/api/server-client.ts`, `/me/session`) without changing it.

## Implemented

| Requirement | Where | Notes |
|---|---|---|
| Server layout fetches the principal; signed-out → `/login?next=`; non-admin → 403 without a redirect loop | `features/dashboard/access.ts` (`getDashboardAccess`), `app/dashboard/layout.tsx`, `app/forbidden.tsx`, `next.config.ts` | React `cache()`, so one principal fetch per request. The layout **and** every page call it (ADR 0007 §3). No Supabase session → `redirect`. `/me/session` 401/403 or no `DEPARTMENT_ADMIN`/`EXECUTIVE_ADMIN`/`SUPER_ADMIN` role → `forbidden()`, a real **HTTP 403** through `experimental.authInterrupts` (ADR 0007 §4). API down → plain-language "couldn't load" message (ADM-01). |
| `noindex` for `/dashboard/**` | `app/dashboard/layout.tsx` metadata, `next.config.ts` `headers()` | `<meta name="robots" content="noindex, nofollow">` plus `X-Robots-Tag: noindex, nofollow` on `/dashboard` and every path below it, including the redirect and the 403 (ADR 0007 §5). |
| Sidebar from a config keyed by required permission, Overview only | `features/dashboard/nav.ts` (`DASHBOARD_NAV`, `visibleNavItems`, `isCurrentNavItem`), `features/dashboard/components/{dashboard-nav,dashboard-sidebar}.tsx` | `permission: null` = every admin who reaches the shell. The layout passes the principal's permission codes; the client filters (UX only). The current page gets `aria-current="page"` and the `primary-50` tint with `text-on-primary` ink, which stays legible in both modes. |
| Mobile drawer (shadcn Sheet) | `components/ui/sheet.tsx` (Base UI Dialog), `features/dashboard/components/dashboard-drawer.tsx` | Below 1024px a "Dashboard menu" button opens a left drawer. Base UI provides the focus trap, scroll lock, Escape, backdrop dismissal and focus return. Choosing a link closes it, and so does widening the window past the breakpoint. Close button "Close dashboard menu". The slide becomes instant under reduced motion. |
| First Zustand store `ui.store` (drawer open state only) | `stores/ui.store.ts` | Module singleton, safe because it is never written during a server render (ADR 0007 §2). |
| Overview with its honest empty state | `app/dashboard/page.tsx` | "Overview", "Signed in as {name}.", empty state (icon + `text-muted` line "There's nothing to show here yet."). No widgets (ADM-02 widgets come with the phases that own the data). |
| Loading state | `app/dashboard/loading.tsx`, `components/ui/skeleton.tsx` | Skeletons on the `border` token, `role="status"` with "Loading…" for screen readers. |
| shadcn components added | `components/ui/{sheet,skeleton}.tsx` | **DropdownMenu not added** (ADR 0007 §9): the shell's only menu is Phase 04's Profile menu. |
| Dev admin account (ADR 0007 §7) | dev database only | The Phase 03 bootstrap script promoted the user's existing account to Super Admin: member reused, MEMBER role kept, SUPER_ADMIN assigned, plus the audit row. A scratch script read the user id, name and email from the dev DB and passed them to the script without printing them. |
| Dev-server password logging (found in this phase, see Issues) | `next.config.ts` `logging.serverFunctions: false` | Next 16's dev server printed every Server Action's arguments, including the sign-in password. |

## Files Changed

- New: `frontend/src/app/dashboard/{layout,page,loading}.tsx`, `frontend/src/app/dashboard/dashboard.test.tsx`,
  `frontend/src/app/forbidden.tsx`, `frontend/src/features/dashboard/{access,nav}.ts` + tests,
  `frontend/src/features/dashboard/components/{dashboard-nav,dashboard-drawer,dashboard-sidebar,dashboard-unavailable}.tsx`
  + tests for nav and drawer, `frontend/src/components/ui/{sheet,skeleton}.tsx`,
  `frontend/src/stores/ui.store.ts`, `frontend/e2e/dashboard.spec.ts`,
  `docs/decisions/0007-phase-05-dashboard-shell.md`, this report.
- Changed: `frontend/next.config.ts` (authInterrupts, noindex headers, server-function logging off),
  `frontend/package.json` + lock (`@base-ui/react` ^1.9.0, `zustand` ^5.1.0),
  `frontend/.env.example` (E2E account variable names), `plan.md` tracker, `DevelopmentStatus.md`.
- Not touched: `backend/**` (Must not touch); auth internals (`proxy.ts`, `lib/auth`, `lib/supabase`,
  `features/auth`) are only consumed.

## Backend

- No code change. Dev database data: one SUPER_ADMIN `user_roles` row for the user's account and its
  audit row, written by the existing bootstrap script.

## Frontend

- See Implemented. Server Components by default: the layout, page, sidebar wrapper, loading,
  unavailable and 403 views are server-rendered. The nav list (it needs `usePathname`), the drawer
  and the Sheet are Client Components.
- Dependencies: `@base-ui/react` 1.9.0 (user-approved, ADR 0007 §1) and `zustand` 5.1.0 (named in
  `TechStack.md` §9). `npm audit` lists 27 advisories, all in pre-existing packages (jest,
  typescript-eslint, next, zod), none in the two added.

## Integration

- Principal → nav filtering: the layout fetches `GET /api/v1/me/session` server-side with the
  session token. It passes `permissions` to the sidebar and drawer, which filter `DASHBOARD_NAV`.
- Verified against the real Supabase dev project and the dev backend: an admin signs in with
  `next=/dashboard` and lands on the Overview. A signed-out request gets a 307 to
  `/login?next=%2Fdashboard` carrying `X-Robots-Tag`.

## Tests

- **Unit / RTL (Jest):** 5 new suites, 43 tests.
  - `access.test.ts`:
    - `hasAdminRole` for each role.
    - Signed out → redirect with `next`, and the API is not called.
    - The token is passed.
    - Each admin role is granted.
    - A Member gets `forbidden()` and is never redirected.
    - A 401 or 403 from the API gives `forbidden()`.
    - A 500, 502, network failure or timeout gives `unavailable`.
  - `nav.test.ts`: filtering by permission, order kept, `DASHBOARD_NAV` is Overview only and open
    to every admin, and the current-item rules.
  - `dashboard-nav.test.tsx`: rendered links filtered by permission, `aria-current`.
  - `dashboard-drawer.test.tsx`: a labelled dialog with the nav. It opens from the keyboard and
    moves focus inside. Escape closes it and returns focus to the trigger. It also closes from the
    close button, on choosing a link, and on widening to desktop.
  - `dashboard.test.tsx`:
    - The layout renders the sidebar, the trigger and the page for an admin.
    - When the API is down it shows the plain-language message, with no page and no nav.
    - A guard rejection propagates.
    - The Overview shows the greeting, the full-name fallback and the empty state.
    - The page checks access itself.
    - The loading view uses `role="status"` and skeletons.
  - Full frontend run: **20 suites / 347 tests passed**.
- **Playwright** (`e2e/dashboard.spec.ts`, 8 tests): 7 passed, 1 skipped.
  - Signed out: 307 to `/login?next=%2Fdashboard` with `X-Robots-Tag`; the query string is kept in
    `next`.
  - Admin, sign-in with `next=/dashboard`: lands on the Overview.
  - Admin, Overview:
    - HTTP 200, `X-Robots-Tag` and the robots meta present.
    - The sidebar shows only Overview, with `aria-current`.
    - The menu button is hidden on desktop.
    - 0 axe WCAG 2.1 AA violations.
  - Admin, phone viewport:
    - The sidebar is not rendered.
    - The drawer opens from the keyboard, and focus stays inside through Tab ×4 and Shift+Tab ×2.
    - 0 axe violations with the drawer open.
    - Escape closes it and focus returns to the trigger.
    - Choosing a link closes it.
  - Reduced motion: the drawer's transition collapses to under 1 ms.
  - **Skipped: Member → 403.** It needs a MEMBER-only account, and the only dev account is now an
    admin. The test checks the account's roles and skips with that reason. The guard's unit tests
    cover the behaviour (`forbidden()`, never a redirect).
- **Full Playwright regression on a production build** (`npm run build && npm run start`):
  **36 passed, 1 skipped** (the same Member test). The run covered app shell, Home, backend health,
  every auth test including the signed-in journey, and dashboard.
- **Gates:** `npm run lint` (ESLint + Prettier), `npm run typecheck`, `npm run build` all pass.
  Backend gates were not run because the backend did not change. Lighthouse is not a Phase 05 gate:
  Home was not touched and the dashboard is not a public page.

## Human Visual Review

- State: **Pending user review**
- Routes and setup:
  - Start both dev servers. Sign in with your account (now Super Admin) at `http://localhost:3000/login`.
  - Open `http://localhost:3000/dashboard`.
  - For the 403 page you need a MEMBER-only account. None exists in dev today.
  - To see the "couldn't load" state, stop the backend and reload `/dashboard`.
- Checklist:
  1. Desktop (1024px and wider):
     - The sidebar card sits left of the content.
     - "Overview" is tinted as the current page.
     - Heading, "Signed in as …" line and empty-state card are aligned.
     - No "Dashboard menu" button.
  2. Tablet and phone (below 1024px):
     - No sidebar; a "Dashboard menu" button above the heading.
     - The drawer slides in from the left over a dimmed backdrop.
     - Title "Dashboard", close button top right, Overview link tinted.
  3. Drawer behaviour:
     - The page behind does not scroll.
     - Escape, the close button, a backdrop tap and choosing a link each close it.
     - Focus returns to the button.
     - With reduced motion turned on in the OS, it appears without sliding.
  4. Empty Overview: icon and the muted line "There's nothing to show here yet."; nothing invented.
  5. Loading skeleton: briefly visible when moving between dashboard pages. With only one page
     today it is hard to see; throttle the network in devtools and click Overview.
  6. 403 page (when a MEMBER-only account exists):
     - "Error 403", the heading, the plain explanation and a "Go to the home page" button.
     - The header still offers Profile ▾ and Log out.
     - The URL stays `/dashboard`.
  7. "Couldn't load" message: heading plus red alert, no sidebar.
  8. The dashboard sits between the site header and footer (ADR 0007 §8). Say if you want a
     full-height dashboard chrome instead.
- User feedback: none yet.

## Requirement Verification

- **ADM-04** (nav by permission) → `visibleNavItems` and `DashboardNav` tests. The E2E checks the
  sidebar shows exactly the permitted items (Overview) for the Super Admin.
- **ADM-02** (Overview) → honest empty state only. The widgets are explicitly later-phase work
  (plan.md Phase 05 "Out of scope: Overview widgets").
- **ADM-01** (plain language) → 403 page, "couldn't load" message, empty-state copy. No codes or
  jargon.
- **Acceptance: "Member cannot render any `/dashboard/**` route"** →
  - Guard unit tests: Member → `forbidden()`, no redirect; 401/403 → `forbidden()`.
  - The layout and every page call the guard.
  - The browser-level proof is pending a MEMBER-only account (see Issues).
- **Acceptance: "nav shows only permitted items"** → as ADM-04.
- **Acceptance: "the shell is keyboard-operable"** → Playwright keyboard drawer test (open, focus
  trap, Escape, focus return), RTL drawer tests, skip link unchanged. 0 axe violations with the
  drawer open and closed.
- **Acceptance: "no indexing"** → robots meta and `X-Robots-Tag` asserted on 200 and 307; 403 is
  covered by the header rule and Next's injected meta.
- **Architecture §72 / TechStack §21** → the role check only shapes the UI. No dashboard API
  exists yet, and every later one is authorised by NestJS.
- **TechStack §37** → Zustand holds only UI state, and the principal is not mirrored into it.

## Issues Found

1. **Dev server logged Server Action arguments, including passwords (security, introduced with
   Phase 04's sign-in and register actions).** Next 16's dev server prints each Server Function
   call with its arguments by default. The sign-in password appeared in plain text in the dev log,
   against AGENTS.md §8. Classified as blocking (credential logging) and fixed (below).
2. **Playwright failure reports store form values.** On a failure, `test-results/**/error-context.md`
   contains the page's accessibility snapshot, including the email and password typed into the
   login form. The folder is git-ignored. During this phase I read one such file and the dev-server
   log before the fix, so the dev account's credentials passed through this session's tool output.
   They are not repeated in any file or report. The artifacts were deleted after every run. Worth
   changing that dev password if you treat the session transcript as sensitive.
3. **Member → 403 not provable in a browser today.** It needs a MEMBER-only dev account; the user
   chose to promote their only account (ADR 0007 §7). The guard's unit tests cover it.
4. **Non-blocking:**
   - The sign-in round trip with `next=/dashboard` takes about 5s against the remote database.
     The one test that waits on it has a 15s URL timeout.
   - "The destination stream closed early" appears in the server log when a test ends during an
     in-flight navigation; it is benign.
   - A Windows libuv assertion (`UV_HANDLE_CLOSING`) printed once during the production E2E run,
     with no test effect.

## Issues Fixed

- Issue 1: `next.config.ts` `logging: { serverFunctions: false }`. Confirmed: after the restart,
  sign-in POSTs log only method, path and timing. The old log lines went with the restarted dev
  server.
- The admin sign-in test initially failed on Playwright's 5s default while the server answered in
  about 5s. The timeout is now 15s, with the reason in a comment; nothing else changed.

## Acceptance Criteria

- Implementation gate: **PASS**, with the Member → 403 browser test skipped for the documented
  reason. It is unit-tested.
- Human visual review: **Pending user review**

## Next Phase

- Not executed (Phase 06 — Admin Accounts & Role Assignment).
