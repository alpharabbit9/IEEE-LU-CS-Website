# 0007 — Phase 05 dashboard shell and route protection

- **Status:** Accepted, 2026-11-25. The user chose the component library (§1) and the dev admin
  account (§7) when starting Phase 05. The other items are implementation choices inside the phase
  scope, recorded here so later phases follow them.
- **Scope:** the `/dashboard` layout, its access guard, the permission-keyed sidebar, the mobile
  drawer and the first Zustand store.
- **Source:** `plan.md` Phase 05, RD-06, RD-10, RD-11; `prd.md` ADM-01, ADM-02, ADM-04;
  `Architecture.md` §§7, 10, 25, 72–73, 79; `TechStack.md` §§5, 9, 21, 37, 40; `design.md` §§2, 8–10;
  ADR 0003 §6 (shadcn setup); ADR 0006 (session transport).

## Decisions

### 1. shadcn components build on Base UI (user choice)

ADR 0003 §6 left the primitive library open until the first component that needs one. The mobile
drawer (Sheet) is that component: it needs a focus trap, Escape, scroll lock and focus return.
The user chose **Base UI** (`@base-ui/react`), which matches the `base-nova` style already in
`components.json` and is the shadcn CLI's default. Later phases add Dialog, Select, Checkbox and the
rest on the same library.

The components are written from shadcn's base-nova source by hand and restyled to the tokens. The
CLI is still not run: it would rewrite `globals.css` and add `tw-animate-css` (ADR 0003 §6). Each
file exports only the parts the app uses.

### 2. Zustand for UI state

`zustand` (named in `TechStack.md` §9) is added with the first store, `stores/ui.store.ts`, which
holds only whether the mobile drawer is open. The store is a module singleton. That is safe in the
App Router only because nothing writes to it during a server render: it changes in browser event
handlers alone, so every server render reads the initial value. A store that is ever written on the
server must be created per request instead.

### 3. One guard for the layout and every page

`features/dashboard/access.ts` exports `getDashboardAccess()`, wrapped in React `cache()` so one
request fetches the principal once. Both `dashboard/layout.tsx` and every dashboard page call it.
The page call is not redundant. A layout does not re-render on client-side navigation, so the
page call re-checks access on every navigation. It also means a page never renders for someone
the layout turned away.

| Situation | Result |
|---|---|
| No Supabase session | `redirect('/login?next=/dashboard')`. `src/proxy.ts` already redirects with the exact path and query string; this is the backstop. |
| Signed in, `GET /me/session` answers 401 or 403 (no live member) | 403 page |
| Signed in, no `DEPARTMENT_ADMIN`, `EXECUTIVE_ADMIN` or `SUPER_ADMIN` role | 403 page |
| API unreachable, timed out or 5xx | The layout shows a plain-language "couldn't load" message (ADM-01) instead of the shell |
| Admin role | The shell renders |

A signed-in member is never redirected to `/login`. That would loop, because the session is valid.
The role check only decides whether the shell renders. Every dashboard API call is still authorised
by NestJS (`Architecture.md` §72, `TechStack.md` §21).

### 4. A real 403 response through `forbidden()`

The 403 page is `app/forbidden.tsx`, rendered by Next's `forbidden()`. Next answers with HTTP 403 and
injects `<meta name="robots" content="noindex">`. `forbidden()` needs the `experimental.authInterrupts`
flag in `next.config.ts`. The alternative, rendering a message from the layout, would answer 200 for
a page the visitor may not open. The flag is pinned with Next 16.3.7. If a later Next release changes
it, the fallback is to render the same component from the layout.

### 5. `noindex` twice

`dashboard/layout.tsx` sets `robots: { index: false, follow: false }` metadata. `next.config.ts` also
sends `X-Robots-Tag: noindex, nofollow` on `/dashboard` and every path below it. The header covers
responses that carry no page metadata, such as the 403 and error responses.

### 6. Sidebar config keyed by permission

`features/dashboard/nav.ts` holds `DASHBOARD_NAV`, an array of `{ href, label, icon, permission }`.
`permission: null` means every admin who reaches the shell sees the item. Today the array has only
Overview. Each later phase appends its item with the permission code its page needs (ADM-04, RD-11),
in the same change that seeds that permission (RD-10). The layout passes the principal's
permission codes to the client sidebar, which filters the array. Filtering only shapes the UI.

### 7. Dev admin account: the user's own account is promoted (user choice)

The user's existing account becomes the dev database's first Super Admin through the Phase 03
bootstrap script. Their existing member record is reused and keeps its MEMBER role. The admin
browser test signs in with `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`. The member test
(`E2E_MEMBER_*`) checks the account's roles first and skips when the account holds an admin role,
since no MEMBER-only account exists any more. Unit tests of the guard cover "Member gets 403". The
browser test runs again once a MEMBER-only dev account exists.

### 8. Layout inside the site header and footer

The phase's file list is `app/dashboard/`, `features/`, `stores/`, so the dashboard renders inside
the existing root shell: site header (logo, Profile menu), then the dashboard, then the footer. On
desktop (1024px and up) the sidebar sits to the left of the content. Below that a "Dashboard menu"
button opens the left drawer. A dashboard with its own full-height chrome would mean moving the
public pages into a route group. That is a separate change the user can ask for after visual review.

### 9. DropdownMenu not added yet

The plan names DropdownMenu with "only what the shell uses". The shell's only menu is the Phase 04
Profile menu in the site header, which is already keyboard-operable and tested. Replacing it would
be a refactor of Phase 04 code with no change in behaviour. DropdownMenu arrives with the first
component that needs a new menu.

### 10. Skeleton

`components/ui/skeleton.tsx` is shadcn's Skeleton on the `border` token (design.md §9: skeletons,
not spinners). `dashboard/loading.tsx` uses it for the content area during navigation inside the
dashboard. The first visit waits on one API call in the layout before anything streams.
