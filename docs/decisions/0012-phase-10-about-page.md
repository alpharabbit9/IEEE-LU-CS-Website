# 0012 — Phase 10: About page, rich text and public-page motion

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of
  Phases 10–13 ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 10 — About Page (ABT-01, ABT-02, ABT-03, ABT-05; NC-13, NC-14, NC-18; RD-20)

## 1. Editor, format and sanitiser (NC-18)

- Editor: **Tiptap 3** (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`), dashboard only.
- Stored format: HTML, limited to `p br strong em h3 h4 ul ol li blockquote a[href]`. `h1`/`h2`
  belong to the page. Links: `https`, `http`, `mailto` and same-site paths, always
  `rel="noopener noreferrer"`. The editor offers exactly this set.
- Sanitiser: **`sanitize-html`** on the backend, run on write **and** again on read
  (`common/rich-text`). The frontend renders only what the API returned; it has no second sanitiser.
- Later phases (posts, projects, event reports) reuse both.

## 2. Content shape (RD-20)

One `site_settings` row, key `about.content`: `intro`, `affiliation`, `university`, `mission`,
`vision`, `objectives` (HTML or null) and `activities` (description per card key). No migration.

- The nine card titles are the fixed list of ABT-03, in code; only a one-sentence description
  (240 characters) is editable.
- Limits per section: 5,000 characters of text, 20,000 of markup.
- The key has its own endpoints and is not in the text registry, so it never appears in
  `GET /settings/public` or on the Site details page.
- Audit entries hold only the changed parts, as readable text.

## 3. Who edits (NC-14)

`settings.manage`, Super Admin only, like all website settings (prd.md §3.4).

## 4. Motion without a library

design.md §8 and TechStack.md name Framer Motion. It was **not** added: the effects needed (staged
hero entrance, line drawing, scroll reveal, hover) are done with CSS and one 40-line client
component, at no bundle cost. Rules:

- The server sends everything visible. `Reveal` hides only what is still below the screen after
  hydration, so content never depends on JavaScript.
- Movement runs only under `prefers-reduced-motion: no-preference`.
- Scroll-linked drift uses CSS `animation-timeline`, a progressive enhancement.
- Nothing loops. Cards that are not links change colour on hover but do not lift, so they do not
  look clickable.

If a later phase needs exit or layout animation, Framer Motion can still be added then.

## 5. Seeded links

Header "About"; footer "About" under a "Chapter" heading. `DEFAULT_NAVIGATION` entries may name a
heading (`under`), created when first needed. A link is still added only when its address is absent
from that menu.

## 6. No invented copy (NC-13)

The chapter has not supplied text. Empty sections are not shown; the page opens with the hero and
the nine cards.
