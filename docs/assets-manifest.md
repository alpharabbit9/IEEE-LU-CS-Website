# Static asset manifest

Every static image, icon, SVG and logo shipped in `frontend/public/assets/` is listed here (Frontend Asset Convention, `plan.md` §7.0, RD-23). One row per file. Add the row in the same change that adds the file.

Rules in short: one sub-folder per section or page; the asset must be relevant to its section; a licence that allows redistribution in a public repository; downloads approved by the user first.

**Status:** `final` = the chapter's own file. `stand-in` = a downloaded photograph used during development (NC-21, ADR 0003 §9). Replace a stand-in by saving the chapter photo under the **same file name and crop**, then set the row to `final` and update source, credit and size. Phase 45 checks that no `stand-in` reaches production unless you choose to keep it.

| Status | File | Section / page | Source | Licence / ownership | Credit | Added | Size | Alt text | Why relevant |
|---|---|---|---|---|---|---|---|---|---|
| final | `frontend/public/assets/brand/ieeelogo.png` | Brand: public header (Phase 01) and footer base row (Phase 09, ADR 0011 §1) | Supplied by the chapter (placed in `frontend/assets/` by the user) | Chapter-owned. IEEE and IEEE Computer Society marks are subject to IEEE brand rules (Q-11, still to be confirmed with the chapter advisor) | none | 2026-10-02 | 42,031 bytes, 500 × 175 px, transparent PNG | "IEEE Computer Society, Leading University Student Branch Chapter" | The chapter's own logo. Its lettering is white, so it is only shown on a near-black surface and is never recoloured or redrawn (`design.md` §1). |
