# 0010 — Phase 08: Site settings and navigation (backend)

- Status: Accepted for implementation (§1–§3 answered by the user on 2026-11-30); the rest are
  implementation choices within Phase 08 scope, user review pending
- Date: 2026-12-01
- Phase: 08 — Site Settings & Navigation — Backend (ADM-07, FOOT-01, ADM-04; NC-05, NC-14)

## 0. Phase order

Phase 07 (Audit Log Viewer) was drafted but not yet reported when Phase 08 was requested (its report
was completed in a parallel session on 2026-11-30). The user chose to run Phase 08 without waiting
and without touching the Phase 07 work. Phase 08 depends only on Phase 03. No Phase 07 file was
edited; Phase 08 adds three entity types to `audit-actions.ts`, which the viewer lists as plain
entity types.

## 1. Permission (NC-05)

One code, `settings.manage`, guards every settings and navigation admin route. Seeded for
`SUPER_ADMIN` only (prd.md §3.4 "Website settings": Super Admin only; R-04 says the Executive Admin
cannot manage site settings). Department and Executive Admins and Members get 403
`INSUFFICIENT_PERMISSION`.

## 2. Headings without a URL (NC-14)

`navigation_items.url` is nullable, which `schema.md` §25 does not state. A top-level item without
a URL is a heading that groups its children (footer columns "Chapter", "Explore"…; header "More ▾",
prd.md §4.1). A child must have a URL. Enforced twice:

- DB: `CHECK (parent_id IS NULL OR url IS NOT NULL)`, plus `parent_id <> id`, `display_order >= 0`
  and a non-blank label.
- Service: 422 `NAVIGATION_URL_REQUIRED`.

The public tree drops a heading left with no visible children, so a menu degrades cleanly.

## 3. Schema notes

- Migration `0003_settings_navigation` (the plan named it `0002_…`, but `0002_member_section` was
  taken in Phase 04).
- `navigation_items.location` is a PostgreSQL enum `navigation_location` (`HEADER`, `FOOTER`).
- `navigation_items.parent_id` → `navigation_items.id`, `ON DELETE RESTRICT`. Index on
  `(location, parent_id, display_order)`.
- `required_permission` holds a `permissions.code` (the column is not named `_id`, so it is not a
  FK). The service checks the code exists through a new read-only
  `access-control/PermissionCatalogService` (422 `UNKNOWN_PERMISSION`).
- `site_settings.updated_by` holds the acting Supabase auth UUID with no FK, like `assigned_by`
  and `changed_by` (RD-04).
- Neither table has `deleted_at`, and `schema.md` §24–25 gives them none. They are configuration,
  not history: deleting a navigation item or clearing a setting removes the row, and the audit row
  keeps the old value. Hiding (`is_visible = false`) is the non-destructive option for navigation.

## 4. Settings registry

`backend/src/settings/settings-registry.ts` is the list of keys that may exist. Each entry has a
kind (`text`, `email`, `https-url`), a maximum length, `isPublic` and `isRequired`. Initial keys
(schema.md §24): `chapter.name|email|address|university|location|facebook|linkedin|github`,
`footer.copyright`, all public; only `chapter.name` is required. `homepage.*` keys arrive with the
phases that use them.

- Values are stored as JSONB strings, trimmed, without control characters.
- `PATCH /api/v1/admin/settings` takes `{ values: { key: value | null } }`. Every value is
  validated first (400 `VALIDATION_ERROR`, detail field `values.<key>`; unknown keys are refused).
  Then the changed keys are written in one transaction, one audit row each: CREATE / UPDATE /
  DELETE, entity type `site_setting`, entity id = the key, before/after `{ key, value }`. Unchanged
  keys write nothing. `null` or blank clears an optional key.
- The public endpoint reads the registry's public keys, not the table, so a stray row (or a future
  non-public key) can never leak. Secrets are never settings.

## 5. Navigation rules

- At most two levels. The parent must exist, be in the same location and be top-level
  (422 `NAVIGATION_PARENT_INVALID` / `NAVIGATION_DEPTH_EXCEEDED`). An item with children cannot move
  under another item. An item cannot be its own parent (422 `NAVIGATION_CYCLE`). With two levels
  this rules out every cycle.
- URL: a same-site path starting with `/` (not `//`, no backslash or whitespace) or an absolute
  `https://` URL without credentials. Anything else is 400.
- An item's location is fixed after creation.
- New items go to the end of their level. Moving an item to another parent puts it at the end there.
- `PUT /admin/navigation/order` takes the complete id list of one level (422
  `NAVIGATION_ORDER_MISMATCH` otherwise). One audit row, entity type `navigation_order`, entity id
  `<LOCATION>` or `<LOCATION>/<parent id>`, before/after = the labels in order.
- `DELETE` refuses an item with children (422 `NAVIGATION_ITEM_HAS_CHILDREN`).
- Item audit rows (entity type `navigation_item`) name the parent by label, not id (ADM-01).
- Concurrency: every write locks the rows it reads (`SELECT … FOR UPDATE`, in id order) before
  checking the rules, so two concurrent moves cannot together build a third level (tested).

## 6. Public read contract (for Phase 09)

| Endpoint | Auth | Response | `Cache-Control` |
|---|---|---|---|
| `GET /api/v1/settings/public` | none | `{ values: { "<key>": string \| null } }`, every public key present | `public, max-age=60, stale-while-revalidate=300` |
| `GET /api/v1/navigation?location=HEADER\|FOOTER` | optional bearer token | `{ location, items: [{ id, label, url \| null, children: [{ id, label, url, children: [] }] }] }`, visible items only, in order | anonymous: same as above; signed in: `private, no-store`; always `Vary: Authorization` |

- Items with `required_permission` appear only when the request carries a valid token of someone
  holding that permission (ADM-04). The route is `@Public()` with a new `@IdentifyIfSignedIn()`:
  a missing, invalid or expired token, or an identity-provider outage, makes the caller anonymous
  instead of failing, so the answer can only show less. `JwtAuthGuard` is the only place that reads
  the token.
- Backend caching: both reads are held in process memory and invalidated after every committed
  write (one instance, no Redis; AGENTS.md §6). A load that began before a write is not kept.
- Frontend (Phase 09) server-side fetch: anonymous `fetch(url, { next: { revalidate: 60, tags:
  ['site-settings'] } })` and `['navigation:HEADER']` / `['navigation:FOOTER']`. The backend cannot
  call Next's `revalidateTag`; after a successful dashboard write through the Next server, Phase 09
  calls `revalidateTag` for the matching tag. Otherwise the 60 s revalidation bounds staleness.
  A signed-in header fetch (permission-gated items) must not use the shared data cache
  (`cache: 'no-store'`). *Superseded for the frontend by ADR 0011 §2: every visitor gets the
  shared anonymous menus.*

## 7. Seeds

- `settings.manage` → `SUPER_ADMIN`.
- `chapter.name` = "IEEE Computer Society Leading University Student Branch Chapter", created only
  when missing; a value edited by a Super Admin is never overwritten.
- Navigation: only HEADER **Home** (`/`), the only public page that exists. Created when no item
  with that location and URL exists. Consequence: if a Super Admin deletes Home, the next seed run
  recreates it; hide it instead to keep it out of the menu. Each later phase adds its own page's
  item to `DEFAULT_NAVIGATION` (RD-11).
