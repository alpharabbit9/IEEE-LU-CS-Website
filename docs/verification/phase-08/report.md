# Phase 08 — Site Settings & Navigation — Backend: completion report

```text
Phase:  08 — Site Settings & Navigation — Backend
Status: In progress. Implementation and automated verification reported 2026-12-01; user
        acceptance pending. No UI in this phase, so no visual review.
Branch: phase/03-access-control-auth (uncommitted; nothing committed or pushed)
```

## Context

- The user asked to execute Phase 08 on 2026-11-30. Phase 07 was then marked "Not started" in the
  tracker, although its code and ADR existed; a parallel session reported it later that day.
- Blocking questions asked before coding, answers recorded in **ADR 0010**:
  - Phase order: run 08 now and leave the Phase 07 work untouched (§0).
  - NC-05: one permission, `settings.manage`, Super Admin only (§1).
  - NC-14: a top-level heading may have no URL; a child must have one (§2).
- Phases 00–07 are still In progress and unaccepted.

## Implemented

| Requirement (plan.md Phase 08) | Where | Notes |
|---|---|---|
| Tables `site_settings`, `navigation_items` (schema §24–25) | `prisma/schema.prisma`, `prisma/migrations/0003_settings_navigation/` | Named `0003_…` because `0002_member_section` exists (ADR 0010 §3). Enum `navigation_location`; self-FK `RESTRICT`; CHECKs: child has URL, not own parent, `display_order >= 0`, non-blank label. |
| Typed settings registry with a validator per key | `src/settings/settings-registry.ts` | The 9 schema §24 keys; kinds `text` / `email` / `https-url`, max length, public, required. Trimmed, control characters refused. |
| `GET /api/v1/settings/public` (whitelisted, in-process cache, invalidated on write, HTTP cache headers) | `public-settings.controller.ts`, `site-settings.service.ts`, `public-read-cache.ts` | Reads the registry's public keys only; `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Cache keeps no load that started before a write. |
| `GET /api/v1/navigation?location=HEADER\|FOOTER` (tree; `required_permission` filtered server-side) | `public-settings.controller.ts`, `navigation/navigation-query.service.ts`, `navigation/navigation-tree.ts` | Visible items only, hidden parent hides children, empty headings dropped. Optional sign-in via new `@IdentifyIfSignedIn()` (ADM-04); bad token → anonymous. Signed-in answers `private, no-store`; `Vary: Authorization`. |
| Admin settings read/update (`settings.manage`) | `admin-settings.controller.ts`, `site-settings.service.ts` | `GET /admin/settings` (every key with value and rules); `PATCH /admin/settings` all-or-nothing, one audit row per changed key, no-op keys write nothing, `null` clears an optional key. |
| Navigation create / update / reorder / hide / delete (`settings.manage`) | `navigation/admin-navigation.controller.ts`, `navigation/navigation.service.ts` | `GET /admin/navigation?location=`, `POST`, `PATCH /:id` (edit, move, hide/show), `PUT /order`, `DELETE /:id`. Rows locked `FOR UPDATE` in id order before rule checks. |
| Validation: max depth 2, no cycles, same-site path or `https://` | `navigation/navigation-url.ts`, `navigation/dto/navigation-input.dto.ts`, `navigation/navigation.errors.ts` | 400 for URL format; 422 `NAVIGATION_DEPTH_EXCEEDED`, `NAVIGATION_CYCLE`, `NAVIGATION_PARENT_INVALID`, `NAVIGATION_URL_REQUIRED`, `NAVIGATION_ITEM_HAS_CHILDREN`, `NAVIGATION_ORDER_MISMATCH`, `UNKNOWN_PERMISSION`. |
| Every write audited | `audit/audit-actions.ts` (+3 entity types) | `site_setting` (id = key), `navigation_item`, `navigation_order`; parent named by label (ADM-01). In the write's transaction. |
| Seeds | `prisma/seed.ts` | `settings.manage → SUPER_ADMIN`; `chapter.name` created only when missing; navigation = HEADER Home (`/`) only. |
| Public read contract for the frontend | ADR 0010 §6 | Response shapes, cache headers, Next `revalidate: 60` + tags `site-settings`, `navigation:HEADER`, `navigation:FOOTER`; signed-in header fetch uncached. |

## Files Changed

- New: `backend/prisma/migrations/0003_settings_navigation/migration.sql`;
  `backend/src/settings/{settings.module,settings-registry,settings-registry.spec,public-read-cache,site-settings.service,public-settings.controller,admin-settings.controller}.ts`;
  `backend/src/settings/dto/{public-site-settings,admin-setting,update-settings}.dto.ts`;
  `backend/src/settings/navigation/{navigation.service,navigation-query.service,navigation-tree,navigation-url,navigation-url.spec,navigation.errors,admin-navigation.controller}.ts`;
  `backend/src/settings/navigation/dto/{public-navigation,admin-navigation,navigation-input}.dto.ts`;
  `backend/src/access-control/permission-catalog.service.ts`;
  `backend/test/{settings,navigation}.e2e-spec.ts`; `docs/decisions/0010-phase-08-settings-navigation.md`.
- Changed: `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/src/app.module.ts`,
  `backend/src/access-control/{access-control.module,permission-codes,permission-codes.spec}.ts`,
  `backend/src/auth/{jwt-auth.guard,decorators/public.decorator}.ts`,
  `backend/src/audit/audit-actions.ts`, `backend/src/common/errors/error-codes.ts`,
  `backend/test/foundation.e2e-spec.ts` (expected tables, seed counts),
  `backend/test/helpers/{access-fixtures,admin-harness}.ts` (new tables emptied between tests;
  `patch` method); `plan.md` (tracker row), `DevelopmentStatus.md`.
- Outside the listed module (`backend/src/settings/**`, `backend/prisma/**`), by necessity:
  `access-control` (checking a permission code exists through its own service instead of reading
  its table, AGENTS.md §6), `auth` (optional sign-in for ADM-04), `audit-actions.ts` and
  `error-codes.ts` (shared registries). `frontend/**` untouched.

## Backend

- Module `SettingsModule` imports `AuditModule` and `AccessControlModule`; nothing imports it.
  No cycle.
- Swagger: six paths (`/settings/public`, `/navigation`, `/admin/settings`, `/admin/navigation`,
  `/admin/navigation/order`, `/admin/navigation/{id}`) with DTOs and documented error codes;
  asserted by `settings.e2e-spec.ts`.
- No new environment variables, no new dependencies.

## Frontend

- None (out of scope).

## Integration

- Public read contract documented in ADR 0010 §6 for Phase 09's server-side fetch.
- Dev database (`neondb`): migration applied; seed run twice → 1 setting, 1 navigation item,
  `settings.manage` held by `SUPER_ADMIN` only, no duplicates.
- The Phase 07 audit viewer picks up the three new entity types in its filter automatically
  (`AUDIT_ENTITY_TYPES = Object.values(AuditEntityType)`); it shows them without a subject name.

## Tests

| Check | Result |
|---|---|
| `settings.e2e-spec.ts` (real Postgres test DB) | **13/13 pass** — public shape and cache header; a stray `internal.api_key` row never reaches the public or admin response; write → public read updated (cache invalidation); 401; Member, Department Admin, Executive Admin 403 on both routes, nothing written, no audit; admin list; create/update/clear with 4 audit rows (actor, before/after), no-op key writes nothing, `updated_by` set; 400 for unknown key, bad email, http link, clearing the name, non-text value — nothing written (all-or-nothing); bad bodies; Swagger paths |
| `navigation.e2e-spec.ts` | **21/21 pass** — seeded header Home, empty footer, cache/Vary headers; 400 location; footer heading + child, empty heading dropped; permission-gated item hidden from anonymous and Member, shown to Executive Admin (`private, no-store`), forged token → anonymous 200; cache invalidation; 401; 403 on all five admin routes for three roles, nothing changed, no audit; hidden items in admin list; 400 for `javascript:`, `//host`, `http:`, relative; 422 unknown permission; depth, move-with-children, cycle, cross-location parent, child without URL (create and update), 404 — no audit; **concurrent A→B / B→A moves: exactly one 200 and one 422, never three levels**; edit/move/hide/show/reorder/mismatch/delete-blocked/delete with 7 audit rows in order and readable payloads |
| Unit: `settings-registry.spec`, `navigation-url.spec`, `permission-codes.spec` | pass (27 incl. new `settings.manage → SUPER_ADMIN` assertion) |
| Targeted regression (auth guard, seed, fixtures changed): all `src` unit specs + `foundation`, `authentication`, `authorization`, `auth-provider-outage`, `audit-logs` e2e | **19 suites / 181 tests pass** |
| Full backend regression (`npm test -- --forceExit`), run because the auth guard and shared test fixtures changed | **34 suites / 332 tests pass** in one run (1,243 s); was 30 / 273 at Phase 07 |
| Backend lint (ESLint + Prettier), typecheck, `nest build`, `prisma validate` | pass |
| Migrations from empty | all 4 applied to a new schema `phase08_migrate_check` in the test DB; `migrate diff` "No difference detected"; inserting a child with no URL fails on `navigation_items_child_url_check`; schema dropped |
| Seed idempotency | foundation suite (seeds three times; exact counts incl. 3 permissions, 1 setting, 1 navigation item); dev seeded twice, same result |

## Human Visual Review

- State: **N/A** — backend-only phase, no UI (plan.md Phase 08).
- Optional manual check via Swagger (`npm --prefix backend run start:dev`, then
  `http://localhost:4000/api/docs`): `GET /api/v1/settings/public`,
  `GET /api/v1/navigation?location=HEADER`; admin routes need a Super Admin bearer token.

## Requirement Verification

- ADM-07 (Website settings, Super Admin only: nav/footer links, contact details, social links) →
  `settings.manage` seeded for SUPER_ADMIN only; 403 for Executive/Department Admin and Member on all
  seven admin routes (`settings.e2e-spec`, `navigation.e2e-spec`, `permission-codes.spec`).
- FOOT-01 (footer links managed from settings, not hardcoded) → FOOTER navigation items with
  heading columns created and served through `GET /navigation?location=FOOTER` (navigation e2e).
- ADM-04 (navigation renders per the logged-in user's permissions) → server-side filter on
  `required_permission` with optional sign-in; anonymous / Member / Executive Admin cases tested.
- ROLE-03 / audit rule (AGENTS.md §8: settings changes audited) → one audit row per changed
  setting, per navigation write and per reorder, in the same transaction; asserted with actor and
  payload.
- schema.md §24 "Do not store secrets in public site settings" → registry-only keys; non-registry
  row never leaks (tested).
- Architecture §74 / schema.md §32 (integrity in the DB) → CHECK constraints and self-FK RESTRICT;
  CHECK verified on the migrate-from-empty schema.
- Acceptance criteria:
  - "settings and nav are editable via API by Super Admin only" → PASS.
  - "Executive/Department Admin get 403" → PASS.
  - "public endpoints return only public data" → PASS (registry whitelist; visible and permitted
    items only; admin fields such as `requiredPermission`, `isVisible`, `displayOrder` absent from
    the public DTO).

## Issues Found

- Test-only: the first run of the 403 tests built several supertest requests before awaiting them
  one by one, which closed the server between them (ECONNREFUSED); and the long lifecycle test needs
  more than the 30 s default against the remote test database. Fixed in the tests (requests sent
  together as in the Phase 06 suite; 120 s timeout on that one test). No product code changed.
- Relevant non-blocking: if a Super Admin **deletes** the seeded Home item, the next seed run
  recreates it (hiding it is the supported way to remove it; ADR 0010 §7).
- Relevant non-blocking: the in-process caches assume one backend instance (as the architecture
  does). A second instance would serve up to stale values until its own next write.

## Issues Fixed

- The two test issues above.

## Acceptance Criteria

- Implementation gate: PASS
- Human visual review: N/A

## Next Phase

- Not executed. Phase 09 (dashboard settings, header and footer) consumes ADR 0010 §6.
