# Phase 09 — Site Settings & Navigation — Dashboard, Header & Footer: completion report

```text
Phase:  09 — Site Settings & Navigation — Dashboard, Header & Footer
Status: In progress. Implementation and automated verification reported 2026-12-01.
        Open: human visual review and user acceptance.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to execute Phase 09 on 2026-12-01, right after Phase 08 (still unaccepted).
- Questions asked before coding, answers in **ADR 0011**: footer logos = only the existing chapter
  logo (§1); signed-in Playwright tests skip without `E2E_ADMIN_*` and are recorded as pending
  (§6).
- Phases 00–08 are still In progress and unaccepted.

## Implemented

| Requirement (plan.md Phase 09) | Where | Notes |
|---|---|---|
| Public header from `navigation_items`: desktop bar, More ▾ dropdown, active link underlined in `primary-500` | `components/navigation/{desktop-nav,nav-dropdown,nav-link,nav-links}.tsx`, `components/shared/site-header.tsx` | Disclosure pattern, full keyboard support, `aria-current="page"`. Logo is now a home link. Login/Profile from Phase 04 unchanged. No Join Us (Phase 15). |
| Mobile: logo + hamburger + full-screen drawer, same structure | `components/navigation/mobile-nav.tsx`, `components/ui/sheet.tsx` (`side="full"`) | Base UI focus trap, Escape, focus return; closes on following a link. |
| Public footer from settings + FOOTER navigation; base row; degrades cleanly | `components/shared/site-footer.tsx` | Columns = footer headings; Contact from settings; base row with the chapter logo (ADR 0011 §1) and copyright. No Privacy/Terms (NC-14). Empty → base row only. |
| Dashboard `settings/general` | `app/dashboard/settings/general/page.tsx`, `features/settings/components/{site-settings-view,site-settings-form}.tsx`, `setting-fields.ts`, `schemas.ts` | Registry-driven form, grouped; RHF + Zod; only changed keys sent; API field errors mapped; toast. |
| Dashboard `settings/navigation`: add/edit/hide/reorder with up/down controls, parent grouping | `app/dashboard/settings/navigation/page.tsx`, `features/settings/components/{navigation-view,menu-editor,nav-item-row,nav-item-dialog,delete-nav-item-dialog}.tsx` | Header/Footer tabs; Move up/down buttons (no drag-and-drop); hide/show; delete with confirmation; plain-language errors (ADM-01); empty state; skeleton loading; status announced in a live region. |
| Super Admin only; nav items only with `settings.manage` | `features/dashboard/nav.ts`, both pages, `features/settings/permissions.ts` | Sidebar items "Site details" and "Menus". Pages answer 403 without the permission; the API is the real check. |
| Cache strategy: tagged server fetch; save → server action revalidates the tags | `lib/api/server-client.ts` (`cache` option), `features/settings/{public-site,cache-tags}.ts`, `features/settings/actions/refresh-public-site.ts`, `app/layout.tsx` | Shared cached reads for every visitor (ADR 0011 §2); `updateTag` after each successful save (§3). |
| shadcn as needed (Tabs, Textarea, Switch) | `components/ui/{tabs,switch,textarea}.tsx` | On Base UI; no new dependency. |
| Assets | none added | Footer reuses `public/assets/brand/ieeelogo.png`; manifest row updated. Icons from `lucide-react`. |

## Files Changed

- New: `frontend/src/components/navigation/{desktop-nav,mobile-nav,nav-dropdown,nav-link,nav-links}.tsx|ts`,
  `frontend/src/components/navigation/{header-nav,nav-links}.test.ts(x)`,
  `frontend/src/components/shared/site-footer.test.tsx`,
  `frontend/src/components/ui/{switch,tabs,textarea}.tsx`,
  `frontend/src/features/settings/**` (types, cache-tags, public-site, permissions, setting-fields,
  schemas, error-messages, actions, hooks, components, tests),
  `frontend/src/app/dashboard/settings/{general,navigation}/page.tsx`,
  `frontend/e2e/site-settings.spec.ts`, `docs/decisions/0011-phase-09-header-footer-settings-ui.md`.
- Changed: `frontend/src/app/layout.tsx`, `frontend/src/components/shared/{app-shell,site-header,site-footer}.tsx`,
  `frontend/src/components/shared/app-shell.test.tsx`, `frontend/src/components/ui/sheet.tsx`,
  `frontend/src/lib/api/server-client.ts`, `frontend/src/features/dashboard/{nav,nav.test}.ts`,
  `frontend/e2e/app-shell.spec.ts`, `docs/assets-manifest.md`, `plan.md` (tracker row),
  `DevelopmentStatus.md`.
- Outside the listed paths, by necessity: `lib/api/server-client.ts` (opt-in cached GET for public
  reads; tokens are never cached), `components/ui/*`, `components/shared/*`,
  `features/dashboard/nav.ts`. `backend/**` and auth internals untouched.

## Backend

- None (out of scope). Uses the Phase 08 endpoints unchanged.

## Frontend

- Lint (ESLint + Prettier), typecheck (`next typegen && tsc`), production build: pass. New routes
  `/dashboard/settings/general` and `/dashboard/settings/navigation` (dynamic).

## Integration

- Dashboard edit → public change: the Super Admin adds a footer link, renames it, and the new label
  shows on `/` immediately (Playwright, production build, dev backend + dev DB). The test then
  deletes the link; the dev footer was verified empty afterwards.
- Performance: signed-in `/` renders in about 50–100 ms with the shared cached menus, against about
  1.2 s when the menus were fetched with the visitor's token (ADR 0011 §2). Sign-in to `/` took
  about 4.7 s (remote Supabase and database).

## Tests

| Check | Result |
|---|---|
| Frontend unit + RTL (`npx jest`) | **31 suites / 421 tests pass** (was 26 / 391). New: header nav (10: current link, More by mouse and keyboard, arrows/Home wrap, Escape returns focus, closes on focus leaving, external links; mobile drawer structure, background hidden and never focused, Escape + focus return, closes on link, no button when empty), footer (empty state, columns + contact + copyright), `isActiveUrl` (4), schemas (5), settings form (4: groups, client validation, changed-keys-only with clear + refresh, API field errors), menu editor (5: list + groups + empty footer, Move down → order request + refresh + announcement, hide, add-in-group with validation, API reason on blocked delete). Updated: app-shell (logo is a home link), dashboard nav (two items). |
| Flakiness | One full run had 1 failing test during heavy parallel load; it did not recur in the next 5 full runs, and the failing test was not captured. Recorded as unidentified. |
| Playwright (production build on :3100, dev backend on :4001) | `site-settings`, `app-shell`, `home-shell`, `dashboard` specs: **15 passed, 9 skipped, 0 failed**. Skipped: tests needing a MEMBER-only account (the `E2E_MEMBER` account holds Super Admin) and the `E2E_ADMIN` tests (variables unset). |
| Playwright Super Admin journey (run once with the `E2E_MEMBER` Super Admin account mapped to `E2E_ADMIN_*`, ADR 0011 §6) | **2 passed**: edit a footer link → visible on `/` (FOOT-01); settings form loads; axe clean on the Menus page |
| axe WCAG 2.1 A/AA | 0 violations: `/` desktop with the header nav, mobile drawer open, Menus page (footer tab), Site details page |
| Link existence | Every same-site link in header and footer on `/` answers < 400 |
| Updated Phase 01 Playwright checks | Header logo looked up inside the banner (the footer now has one too); footer base row is `surface-inverse` with `text-inverse` copyright |

## Human Visual Review

- State: **Pending user review**.
- Prerequisites: backend (`npm --prefix backend run start:dev`) and frontend
  (`npm --prefix frontend run dev`); sign in as the Super Admin. To see a populated header and
  footer, first add links in **Menus** (for example a header group "More" holding a link to `/`, and
  a footer heading "Chapter" holding a link to `/`) and fill **Site details**.
- Routes: `http://localhost:3000/`, `http://localhost:3000/dashboard/settings/general`,
  `http://localhost:3000/dashboard/settings/navigation`.
- Checklist:
  1. Header, desktop (≥ 1024 px): logo left; links right before Login/Profile; Home underlined in
     orange on `/`; "More ▾" opens a card below it, chevron turns; Escape closes it.
  2. Header, phone: logo + Login/Profile + menu button; the menu covers the whole screen, shows the
     same links with groups as small headings; the close button sits top right.
  3. Footer populated: columns, then Contact (email, social links, address); dark base row with the
     logo and copyright. Footer empty: only the dark base row.
  4. Site details: four groups (Chapter, Contact, Social links, Footer), hints on optional fields,
     inline errors (try an email without "@"), "Settings saved" toast; the change appears on `/`.
  5. Menus: Header/Footer tabs; each link shows its address or "Group heading, no link"; Hidden
     badge; arrow buttons disabled at the ends; Add/Edit dialog with "Place in" and the switch;
     delete confirmation; empty state on an empty menu; layout on a phone.
  6. Compare with `design.md` §9 (Nav) and prd.md §4.1 / §5.2.

## Requirement Verification

- FOOT-01 (footer links managed from settings, not hardcoded) → footer columns and Contact come
  only from navigation items and settings; Playwright edit → visible on `/`; RTL footer tests.
- PRD Phase 1 gate "edit a footer link without developer help" → demonstrated in the Playwright
  Super Admin journey (dashboard UI only, no deploy).
- NFR-01 / prd.md §4.1 (desktop bar, More, mobile full-screen drawer) → DesktopNav, NavDropdown,
  MobileNav; RTL and Playwright phone test.
- Accessibility: keyboard-operable dropdown and drawer (RTL), labelled navigation landmarks
  ("Main", "Footer"), `aria-current`, live-region status in Menus, axe 0 violations.
- "No nav link targets a page that does not exist" → the only seeded item is Home; the Playwright
  link check requests every same-site header/footer link; the dialog tells admins to link only to
  existing pages.
- ADM-07 (Super Admin only) → pages 403 without `settings.manage`; sidebar items only with it; API
  enforced (Phase 08).
- NC-04 → ADR 0011 §1. NC-14 → no Privacy/Terms links.

## Issues Found

- Blocking (fixed): fetching the menus with the visitor's token made every signed-in page about
  1 s slower and pushed sign-in past the tests' 5 s wait. Fixed by using the shared cached menus for
  everyone (ADR 0011 §2).
- Test bug (fixed): the Super Admin journey's cleanup counted delete buttons before the menu had
  loaded, leaving one "E2E link … renamed" footer link in the dev database after the first run.
  The cleanup now waits for the menu and asserts nothing is left; the rerun removed the leftover.
- Test environment: sign-in takes 4–5 s here; this spec allows 15 s for it. The Phase 05
  `dashboard.spec.ts` helper still uses 5 s (not changed: out of scope). Its member test failed on
  that wait in the first run; in the final run it signed in within 5 s and then skipped, because the
  account holds an admin role.
- Expected spec changes: Phase 01 tests updated for the home-link logo and the dark footer base row.
- Relevant non-blocking: permission-gated links are not shown in the public header (ADR 0011 §2).
- Relevant non-blocking: the footer's "Chapter / Explore / Community" columns exist only once a
  Super Admin creates them; their pages arrive in later phases (RD-11).

## Issues Fixed

- The first two items above.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: Pending user review

## Next Phase

- Not executed.
