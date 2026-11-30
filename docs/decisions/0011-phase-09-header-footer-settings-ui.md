# 0011 — Phase 09: Public header and footer, settings dashboard

- Status: Accepted for implementation (§1 and §6 answered by the user on 2026-12-01); the rest are
  implementation choices within Phase 09 scope, user review pending
- Date: 2026-12-01
- Phase: 09 — Site Settings & Navigation — Dashboard, Header & Footer (FOOT-01, NFR-01, NC-04, NC-14)

## 1. Footer logos (NC-04, Q-11)

User's choice: only the chapter's own logo (`public/assets/brand/ieeelogo.png`) appears in the
footer base row. No separate IEEE, IEEE Computer Society or Leading University marks until the
chapter supplies them and the advisor confirms the IEEE brand rules. The logo's lettering is white,
so the base row is a near-black `inverse-surface` bar like the header (design.md §1).

## 2. One shared, cached menu for every visitor

The root layout reads `GET /settings/public` and `GET /navigation?location=HEADER|FOOTER`
**anonymously** for everyone, from Next's data cache (tags `site-settings`, `navigation:HEADER`,
`navigation:FOOTER`; `revalidate: 60`). This changes ADR 0010 §6, which planned a token-bearing,
uncached navigation fetch for signed-in visitors.

Why: measured from this machine, an authenticated API call costs about 1.1 s (token check plus
principal lookup on the remote database), so every signed-in page took about 1.2 s instead of
about 0.1 s. The dashboard offers no way to give a link a required permission, so no
permission-gated links exist to show. The backend still filters them (Phase 08), so a gated item
can never leak; it just does not appear in the public header. A phase that needs gated header
links should revisit this.

## 3. Cache refresh after a save

Dashboard writes go browser → Next proxy → NestJS (RD-06), as in Phases 06–07. After a successful
write, the client calls the Server Action `refreshPublicSite('settings' | 'navigation')`, which
calls Next 16's `updateTag` for the matching tags, so the next public page shows the change at
once. The action changes no data and requires only a signed-in session. If it fails, the save still
stands and pages catch up within 60 s.

## 4. Header and footer structure

- Header: logo (home link), desktop link bar (from `lg`), Login/Profile (Phase 04), and below `lg`
  a menu button opening a full-screen drawer (`Sheet side="full"`). A top-level item with children
  becomes a **disclosure** dropdown (button + list of links, not an ARIA menu): Enter/Space/
  ArrowDown open, arrows/Home/End move, Escape closes and returns focus, focus or a click leaving it
  closes it. The current page's link carries `aria-current="page"` and a `primary-500` underline;
  a dropdown containing the current page is underlined too.
- Footer: each FOOTER heading with children is a column (heading + links); top-level links without
  children form one leading list; then **Contact** from the settings (email as `mailto:`, Facebook /
  LinkedIn / GitHub as text links, address + location), shown only when one exists; then the base
  row (logo, `footer.copyright` or "© <year> <chapter name>"). No Privacy/Terms links (NC-14).
  With nothing configured, the footer is only the base row.
- Column names are data, not code: "Chapter", "Explore", "Community" are created by the Super Admin
  as footer headings when their pages exist. Lucide 1.x has no brand icons, so social links are
  text.

## 5. Dashboard

- Two sidebar items with `settings.manage`: **Site details** (`/dashboard/settings/general`) and
  **Menus** (`/dashboard/settings/navigation`). Each page also answers 403 without the permission.
- Site details: one form built from `GET /admin/settings` (rules from the API registry; labels and
  groups Chapter / Contact / Social links / Footer in `setting-fields.ts`). Only changed keys are
  sent; an emptied optional field is cleared.
- Menus: Header / Footer tabs (Base UI Tabs). Per link: Move up, Move down, Hide/Show, Edit,
  Delete (confirmation). Add/Edit dialog: text, address, "Place in" (top level or inside a group),
  "Show on the website" switch. A group holding links cannot be moved into another group. The
  required-permission field is not offered (see §2).
- New shadcn primitives on Base UI: Tabs, Switch, Textarea; Sheet gained `side="full"`.

## 6. Signed-in browser tests

User's choice: the Super Admin Playwright tests skip without `E2E_ADMIN_*`. For this phase's
evidence they were run once with the existing `E2E_MEMBER_*` dev account, which holds Super Admin
in the dev database (ADR 0007 §7), mapped onto `E2E_ADMIN_*` for that one run only.
