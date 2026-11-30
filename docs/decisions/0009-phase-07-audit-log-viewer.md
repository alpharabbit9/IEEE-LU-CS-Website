# 0009 — Phase 07: Audit log viewer

- Status: Proposed (implementation decisions within Phase 07 scope; user review pending)
- Date: 2026-11-30
- Phase: 07 — Audit Log Viewer (ADM-01, ADM-02, ADM-06, ROLE-03)

The phase block lists no blocking decisions. These are the implementation choices it left open.

## 1. Permission

`audit.read`, seeded for `EXECUTIVE_ADMIN` and `SUPER_ADMIN` (prd.md §3.4, ADM-06; RD-10). Department
Admins and Members get 403 from the API and from `/dashboard/audit`.

## 2. Module placement

The viewer lives in `backend/src/audit/viewer/` as its own `AuditLogsModule`, not inside
`AuditModule`. It needs member names, and `MembersModule` already imports `AuditModule` to write
its rows; putting the viewer in `AuditModule` would create a module cycle (AGENTS.md §6). Names come
from a new read-only `MemberLookupService` exported by the members module. Soft-deleted members are
included so history still names them.

## 3. What the API returns

`GET /api/v1/admin/audit-logs` returns, per entry: id, time, action, entity type, the actor's
**name** (member, `System: <operation>` or `Unknown account`), the subject's name (for member,
role and section records), the `via` flow, and a computed list of changed fields. It never returns
the raw before/after JSON, the entity id, auth user ids, IP address or user agent (ADM-01: no
exposed foreign keys).

## 4. Changed fields and redaction

- Only fields whose value differs are listed; `source` and `via` are context, not changes.
- Private keys (email, phone, student ID, IEEE ID, notes, IP, user agent) and credential-like keys
  (`*password*`, `*token*`, `*secret*`, `*apikey*`, `*privatekey*`) are listed as changed with
  both values withheld (`redacted: true`). Private keys are checked before identifier keys, so
  `studentId`/`ieeeId` are redacted, not dropped.
- Identifier keys (`id`, `*Id`, `*_id`) are dropped from new records (the subject already says who)
  and shown as "changed (hidden)" when a link moves between records.
- Nested objects are flattened to `key: value` text with the same rules.

## 5. Filters

`actor` is a name/email search (resolved to auth user ids by the members module; no match → no
entries), `action` and `entityType` are the backend enums, `from` is inclusive and `to`
exclusive ISO instants. The dashboard sends local-day boundaries so its "To" date reads as
inclusive. A reversed range is a 400 `VALIDATION_ERROR`; the dashboard catches it first and
explains it. Offset pagination, `created_at DESC, id DESC`.

## 6. Dashboard

`/dashboard/audit` ("Activity log" in the sidebar), a filterable table whose sentence opens a
right-hand Sheet with "What changed" in words. The Sheet primitive gained a `right` side. The
Overview's first widget, "Recent activity" (latest 5), shows only to holders of `audit.read`;
other admins keep the existing empty state. Plain-language wording lives in
`features/audit/labels.ts`; unknown future codes fall back to humanized text.
