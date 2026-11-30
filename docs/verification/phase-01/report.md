# Phase 01 — Design System & App Shell: completion report

```text
Phase: 01 — Design System & App Shell
Status: Implemented and verified. Awaiting your acceptance (tracker: In progress → Complete when you accept).
Date: 2026-10-02
```

## Implemented

- **Design tokens** (`frontend/src/styles/tokens.css`): every token in `design.md` §2–5 and §8, **light and dark values both defined**, plus type-scale tokens for the mobile and desktop columns. Dark switches on `data-theme="dark"`; the toggle itself is Phase 43.
- **Tailwind theme mapping** (`theme.css`): tokens become utilities (`bg-page`, `text-primary`, `p-md`, `rounded-md`, `type-h1`, `page-container`, …). Tailwind's default colour palette is removed, so no colour can bypass the tokens.
- **Global styles** (`base.css`): 2px focus ring with 2px offset that no utility can remove, `prefers-reduced-motion` reset, base `bg-page` / `text-primary`.
- **Font:** General Sans (variable) through `next/font/local`, `display: swap`. The file is fetched at build and not committed, because the repo is public and the font licence forbids redistribution through a repository (ADR 0003 §1).
- **shadcn/ui** initialised by hand: `components.json` and the `cn` helper. No components added.
- **Root layout:** `<html lang="en">`, skip link, header (chapter logo only, no links), one `<main id="main-content">`, minimal footer (copyright line from the chapter name, no links).
- **Asset convention (your new instruction):** added to `plan.md` (§7.0 FA convention, NC-21, RD-23, risk row, asset lines in Phases 01/09/10/15/16). The logo moved to `frontend/public/assets/brand/` and `docs/assets-manifest.md` was created.

## Files Changed

New
- `frontend/src/styles/{tokens.css, theme.css, base.css, parse-css-tokens.ts, tokens.test.ts, contrast.test.ts, no-raw-colors.test.ts}`
- `frontend/src/lib/{fonts.ts, utils.ts, utils.test.ts, site.ts}`
- `frontend/src/components/shared/{app-shell.tsx, app-shell.test.tsx, site-header.tsx, site-footer.tsx, skip-link.tsx}`
- `frontend/src/fonts/README.md`, `frontend/scripts/fetch-fonts.mjs`, `frontend/components.json`
- `frontend/e2e/app-shell.spec.ts`
- `frontend/public/assets/brand/ieeelogo.png` (moved from `frontend/assets/`)
- `docs/decisions/0003-phase-01-design-system.md`, `docs/assets-manifest.md`
- `docs/verification/phase-01/` (9 screenshots and this report)

Modified
- `frontend/src/app/{layout.tsx, globals.css, page.tsx, page.test.tsx}`
- `frontend/package.json`, `frontend/package-lock.json` (`clsx`, `tailwind-merge`, `@axe-core/playwright`, `@testing-library/user-event`; scripts `fonts`, `predev`, `prebuild`)
- `.gitignore` (font file), `plan.md` (asset instruction, NC-21 answer, Phase 45 stand-in check, tracker)
- `design.md` v0.4 (approved contrast corrections, `surface-inverse`, `border-strong`, §7 stand-in exception, §9 form field outline, §10 ratios)

## Backend

- Not touched (Phase 01 "must not touch `backend/**`"). The existing backend suite was run as a regression check: 12 suites, 52 tests, all pass.

## Frontend

- See Implemented. Lint, typecheck, unit tests, production build and browser tests all pass (below).

## Integration

- None required. The Phase 00 end-to-end check that the server-side API client reaches `GET /api/v1/health` still passes (backend running against the Neon dev database).

## Tests

| Check | Result |
|---|---|
| Frontend unit tests (`npm test`) | **8 suites, 236 tests pass** (re-run after the contrast corrections) |
| Token completeness: every `design.md` §2–5 and §8 token, light **and** dark, plus explicit dark declarations | pass |
| Tailwind mapping: every colour, spacing and type token has a utility | pass |
| Contrast, both modes: 23 documented pairs × 2 modes = 46 checks, **all meet their target** after the approved corrections (no exceptions), plus the text hierarchy on both surfaces | pass |
| No raw colour outside `tokens.css` (hex, `rgb()`/`hsl()`, default-palette classes). Checked that it fails when a violation is planted | pass |
| Layout render: skip link first in tab order, one banner/main/contentinfo, logo alt text, no links in header or footer | pass |
| `cn` merges the named spacing and pill radius | pass |
| Playwright (Edge), fresh production build: **11 tests pass** (re-run after the corrections) | pass |
| axe, WCAG 2.1 A/AA, at 375, 768 and 1280 | 0 violations |
| Tokens reach the browser: body `rgb(247, 234, 226)`, ink `rgb(22, 19, 22)`, footer 14px, header bar | pass |
| Dark values switch on `data-theme="dark"` (`rgb(69, 48, 39)`) | pass |
| Type scale in the browser at 375 and 1280 (all nine styles) | pass |
| General Sans loads; layout shift while it loads < 0.01 | pass |
| No horizontal scroll at 375, 768, 1280 | pass |
| Skip link: first Tab stop, revealed, ring 2px solid / 2px offset, Enter jumps to `#main-content` | pass |
| Focus-ring rule sits outside every cascade layer | pass |
| Reduced motion collapses animation and transition durations | pass |
| `npm run lint` (ESLint + Prettier), `npm run typecheck`, `npm run build` | pass |
| Lighthouse, production build, **median of 3** (mobile) | **Accessibility 100**, **Performance 92**, Best practices 100, SEO 100, CLS 0.000. Not re-run after the corrections: they changed only token values the shell does not use, and the recaptured screenshots are identical |

## Screenshot Verification

`docs/verification/phase-01/`, light theme, at 375×812, 768×1024 and 1280×800:

- `home-default-*` — near-black header with the logo, `#F7EAE2` page, footer in General Sans.
- `home-skip-link-focused-*` — orange skip link with a visible ring over the dark header.
- `home-reduced-motion-*` — identical to default (nothing animates yet), captured with reduced motion emulated.

I looked at the images. Compared with `design.md`: background `#F7EAE2`, ink `#161316`, Body 16px / Small 14px, 16px mobile and 24px desktop gutters, `radius-sm` on the skip link. The logo reads clearly on the dark bar; it is 48px tall on mobile and 64px from 1024px, after the first capture showed its tagline too small. Cosmetic note: the logo PNG has about 8px of transparent padding, so its mark sits 8px right of the footer text on desktop.

## Requirement Verification

- **NFR-10** (shared tokens, no ad-hoc styling) → all tokens in `tokens.css`; completeness test; raw-colour guard test; default palette removed.
- **NFR-02** (WCAG 2.1 AA, keyboard, focus, reduced motion) → axe 0 violations ×3 viewports; Lighthouse accessibility 100; skip link and focus-ring tests; reduced-motion test; contrast tests for every documented pair in both modes.
- **NFR-09** (dark mode, SHOULD) → every token has a dark value; switch verified in the browser. The toggle is Phase 43.
- **NFR-01** (responsive) → no horizontal scroll and correct type scale at 375, 768 and 1280.

## Issues Found

Resolved by your answers on 2026-10-02 (ADR 0003 §2, §8, §9):
1. **`design.md` contrast gaps:** you approved corrected values. Fixed; see Issues Fixed.
2. **No near-black fill token:** you confirmed `surface-inverse` (`#161316`). Now in `design.md` §2.3.
3. **NC-21 photos:** you allowed downloaded photos as development stand-ins. Recorded in the plan (FA convention, NC-21, Phase 16 and 45), `design.md` §7 and the manifest (new `Status` column). No photo was downloaded in this phase: nothing on the current page shows one. The first stand-ins come with the phase that shows them (Phase 10 About, Phase 16 Home hero), each listed for your OK first.

Still open:
4. **Favicon** waits for the IEEE branding rules (Q-11).
5. **Phase 00** is still "In progress" in the tracker and has no `report.md` (you chose to start Phase 01 first).
6. **Font fetch** needs network access on a clean checkout and in CI.
7. ~~`AGENTS.md` §11 said "real chapter photography only (no stock)".~~ Resolved 2026-10-02: at your request, §11 now points to the NC-21 stand-in exception.
8. Windows prints `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` when the Playwright run exits. It appears after the tests finish and does not affect results.

## Issues Fixed

- Dark `neutral-500` typo (`#babababa`), caught on review before it reached a test run.
- `cn` kept both `p-md p-lg` and `rounded-md rounded-pill`; `tailwind-merge` is now extended for the named spacing and pill radius.
- The focus ring was invisible (1.00:1) on the near-black header; it now flips to `text-inverse` inside inverse surfaces.
- The logo's white lettering vanished on the light page; the header is now a near-black bar and the logo is never recoloured.
- Logo too small on desktop; now 64px from 1024px.
- Test expectations corrected, not weakened: shadow `0.10` vs `0.1` (formatter normalisation), `outline` shorthand containing a `var()`, and `0.01ms` reported as `1e-05s`.
- `page.test.tsx` changed because `<main>` moved from the page to the layout; the landmark assertion now lives in `app-shell.test.tsx`.
- **Contrast corrections (approved):** OKLCH lightness only, hue kept. Light `warning-500` `#876404` (pill 2.35 → 4.93), `success-500` `#387644` (4.35 → 4.80), `neutral-500`/`text-muted` `#696969` (4.20 → 4.66); `primary-700` `#D6572B` (pressed label 3.65 → 4.62); dark `text-muted` `#C6B6A7` (2.54 → 4.60 on cards), `text-secondary` `#D2D2D2` (kept brighter than muted), `danger-500` `#FE9F9E` (3.46 → 4.61 on cards, found while correcting); new `border-strong` for form-field outlines (≥ 3.1:1). `design.md` updated to v0.4 with the same values; the `it.failing` gap list was removed and every pair is now a plain assertion.

## Acceptance Criteria

| Criterion | |
|---|---|
| All tokens present in both modes | **PASS** |
| No raw hex outside tokens | **PASS** |
| Contrast tests pass | **PASS**, every documented pair in both modes |
| Font loads without layout shift | **PASS** (CLS 0.000 in Lighthouse; < 0.01 in the browser test) |
| Skip link works | **PASS** |
| Focus ring visible | **PASS** |
| Lighthouse accessibility ≥ 90 on `/` | **PASS** (100) |
| Standard Gate: lint, typecheck, test, build; screenshots compared and fixed | **PASS** |

**User-run check (needs a person):** a screen-reader smoke test that the skip link is announced and moves focus to the main region.

## Next Phase

Phase 02 — Database Foundation (not started; waiting for "Proceed to Phase 02"). Before it: create a Neon `test` branch and a `backend/.env.test`, because Phase 02 tests will start writing to the database.
