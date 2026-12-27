# 0013 — Phase 11: Partners and the storage foundation

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 11 — Sponsors & Collaborations, Backend (SPO-01..04; NC-19)

## 1. Two views of one feature, and who manages them (NC-19)

- `INDUSTRY` partners are **sponsors** (content domain `SPONSORS`); `COMMUNITY`, `ACADEMIC` and
  `TECHNICAL` are **collaborations** (`COLLABORATIONS`). The mapping lives in one place in code.
- Permission `partner.manage`: Department Admin (only for the domains in their scope), Executive
  Admin, Super Admin.

## 2. Data

- Migration `0004_partners`. `logo_url` is nullable: a partner may be recorded before its logo
  arrives, and then its name is shown.
- **Ending** a partnership sets `end_date` and keeps it public under "Past". **Removing** is a soft
  delete that can be restored. Slugs are never reused.
- Audit entries carry a `subject` (the partner's name), so the activity log reads in plain words.

## 3. Storage

- One public bucket, `public-assets`, created with `npm run storage:setup`. Private buckets come
  with the phase that first stores a private file.
- Uploads are recognised by their bytes, at most 2 MB and 40 megapixels, and always re-encoded with
  `sharp` (longest side 1600 px, metadata dropped). SVG is refused: it can carry scripts.
- Order: upload the new file, save the row, then delete the old file. A failure can leave an unused
  file behind, never a row pointing at nothing.

New dependency: `sharp` (flagged in AGENTS.md §14).
