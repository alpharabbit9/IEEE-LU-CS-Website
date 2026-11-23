# 0003 — Phase 01 design system and app shell decisions

- **Status:** Accepted, 2026-10-02. Items 1–3 answered at the Phase 01 blocking gate; items 2 (`surface-inverse`), 8 (contrast corrections) and 9 (NC-21 photos) confirmed by the user after the Phase 01 report. Item 6 is applied as proposed and awaits explicit approval.
- **Scope:** font delivery, logo and header, asset convention, token architecture, shadcn setup, design.md corrections, stand-in photos
- **Source:** `plan.md` Phase 01, RD-15, NC-04, NC-21, RD-23 (new), Q-11

## Decisions

### 1. RD-15 — General Sans, fetched at build, never committed (approved)

The user chose to self-host **General Sans** (variable `woff2`, weights 400/500/600 from `design.md` §3).

The repository is **public**, and the ITF Free Font License v2.0 allows self-hosting on our own website but forbids redistributing the font through "any repository". The user therefore chose: **do not commit the font file**.

- `frontend/scripts/fetch-fonts.mjs` downloads `GeneralSans-Variable.woff2` from Fontshare into `frontend/src/fonts/` and verifies a pinned SHA-256. It runs before `npm run dev` and `npm run build` (`predev`, `prebuild`) and is silent when the file is already correct.
- `.gitignore` excludes `frontend/src/fonts/*.woff2`. `frontend/src/fonts/README.md` (committed) explains why.
- The deployed site still self-hosts the font: `next/font/local` bundles it into the build output.
- Consequences: a fresh clone and every CI build need network access to Fontshare once. If Fontshare publishes a different file the checksum fails the build on purpose; re-read the licence, then update the pin. Switching to Neue Montreal later means changing `src` in `src/lib/fonts.ts` only.
- Alternatives the user declined: make the repo private and commit the file; commit it anyway; use an OFL font.

### 2. NC-04 — chapter logo and a near-black header (approved)

The user supplied `ieeelogo.png` (500 × 175, transparent). Its lettering is **white**, so it is unreadable on the light page, and `design.md` §1 says the logo is never recoloured or redrawn.

- The logo lives at `frontend/public/assets/brand/ieeelogo.png` and is the first row of `docs/assets-manifest.md`.
- The header is a **near-black bar** (`design.md` §2.3 describes `text-inverse` as "text on near-black fills (dark nav bars)").
- `design.md` defined no token for that fill, so `--surface-inverse: #161316` was added: the near-black from the source palette, the same in both modes. **Confirmed by the user** and added to `design.md` §2.3 (v0.4).
- The default focus ring (`text-primary`, near-black in light mode) is 1.00:1 against that bar. Inside an inverse surface the ring flips to `text-inverse` (`--focus-ring-color`, utilities `inverse-surface` and `focus-ring-inverse`). Same rationale as `design.md` §10: the ring always uses the ink that contrasts.
- The header has no links (plan.md Phase 01); the logo is not yet a link.
- The favicon is deferred: the logo is a wide lockup and how its mark may be cropped belongs to the open IEEE branding question (Q-11).

### 3. RD-23 — static asset convention (user instruction, recorded in plan.md §7.0)

Static assets live in `frontend/public/assets/<section>/`, one sub-folder per section or page, created by the phase that first needs the file; every file is listed in `docs/assets-manifest.md`; downloads are approved per phase and need a licence that allows redistribution in a public repository. NC-21 (downloaded photographs vs `design.md` §7 "real chapter photography only") is answered in item 9.

### 4. Token architecture

- `src/styles/tokens.css`: one custom property per token in `design.md` §2–5 and §8, light values in `:root`, dark values in `:root[data-theme='dark']`. Tokens whose names collide with a Tailwind namespace (radius, shadow, ease) sit in `@theme static` so there is one definition. It is the only file allowed to hold raw colours.
- `src/styles/theme.css`: maps tokens to Tailwind (`@theme inline`, so utilities follow the active theme). **Tailwind's default palette is removed** (`--color-*: initial`), so no colour can bypass the tokens. Named spacing (`p-md`, `gap-lg`), `page-container`, `type-*` classes (size, line-height and weight in one class), `text-*` colour utilities and `duration-*` are defined here.
- `src/styles/base.css`: global focus ring (unlayered, so `outline-none` cannot remove it), `prefers-reduced-motion` reset, base background and text.
- **Dark mode is attribute based** (`data-theme="dark"`), not `prefers-color-scheme`. Phase 43 adds the toggle and decides how the system preference is used. Until then the site renders light for everyone.
- **Type scale:** the desktop column applies from 1024px (`design.md` §4 "desktop"); tablet uses the mobile column.
- **Breakpoints:** Tailwind's `sm` (640px) and `lg` (1024px) coincide with `design.md` §4 tablet and desktop, so the defaults are kept.
- **`text-primary` is the near-black ink**, as in `design.md` and `AGENTS.md`, not the brand orange (`primary-500`).

### 5. Dependencies (approved by TechStack or ADR 0001)

`clsx` and `tailwind-merge` (the `cn` helper that shadcn/ui uses; `tailwind-merge` is extended for the named spacing and the pill radius). Dev: `@axe-core/playwright` and `@testing-library/user-event`, both approved in ADR 0001 for "first use in Phase 01".

### 6. shadcn/ui — configured by hand, no components (applied as proposed)

`components.json` mirrors what the current CLI (4.21) generates (`style: base-nova`, `cssVariables: true`, Lucide icons, `@/` aliases), and `src/lib/utils.ts` holds `cn`. `shadcn init` itself was **not** run in the repo: it rewrites `globals.css` with its own colour variables, adds a Button component and a Geist font, and installs six packages the phase does not need. It was run on a throwaway copy to read its output.

Notes for the first phase that adds a component: (a) the CLI's default style, `base-nova`, builds on Base UI; use `--base radix` if Radix is preferred, and decide before the first `add`; (b) the CLI will ask for `tw-animate-css` and `shadcn/tailwind.css` imports; (c) shadcn's semantic colours (`background`, `primary`, ...) are not mapped yet. Its `primary` means the brand fill, while `text-primary` here is ink, so map them when the first component is restyled to the tokens.

### 7. Home page and layout

`<main id="main-content">` moves from `page.tsx` into the shared `AppShell` (skip link, header, main, footer). `HomePage` renders nothing until a phase owns a section. `page.test.tsx` was changed accordingly (the landmark assertion moved to `app-shell.test.tsx`).

### 8. design.md contrast corrections (approved by the user, 2026-10-02)

Measuring every pair `design.md` documents showed several below the targets its own §10 sets (normal text 4.5:1, UI boundaries 3:1). The user approved corrected values. Each was found by changing **only OKLCH lightness** (hue kept) until the pair cleared its target with a little headroom (4.6:1 for text, 3.1:1 for outlines). `design.md` was updated to v0.4 with the same values.

| Token | Mode | Before | After | Before → after (worst relevant pair) |
|---|---|---|---|---|
| `warning-500` | light | `#C79A2E` | `#876404` | 2.35 → 4.93 on `warning-50`; 4.62 on `bg-page` |
| `success-500` | light | `#3F7D4A` | `#387644` | 4.35 → 4.80 on `success-50`; 4.64 on `bg-page` |
| `neutral-500`, `text-muted` | light | `#707070` | `#696969` | 4.20 → 4.66 on `bg-page` |
| `primary-700` (pressed) | both | `#C24515` | `#D6572B` | ink label 3.65 → 4.62; still darker than hover `primary-600` |
| `text-muted` | dark | `#948577` | `#C6B6A7` | 2.54 → 4.60 on `surface-card` |
| `text-secondary` | dark | `#BABABA` | `#D2D2D2` | 4.67 → 6.00 on `surface-card`, raised so it stays brighter than the corrected `text-muted` |
| `danger-500` | dark | `#E38686` | `#FE9F9E` | 3.46 → 4.61 on `surface-card` (form error text; found while correcting) |
| `border-strong` (new) | light / dark | — | `#928378` / `#AD9280` | form field outlines: 3.10 on `bg-page`, 3.66 on white / 4.22 and 3.11 (`border` stays for decorative dividers) |

`src/styles/contrast.test.ts` now asserts every documented pair in both modes with no exceptions, plus the text hierarchy (`text-primary` > `text-secondary` > `text-muted`) on both surfaces.

### 9. NC-21 — downloaded photographs as development stand-ins (approved by the user, 2026-10-02)

The user's answer: "for now add downloaded photos, I will replace them as required … for development you can download and use pictures."

- This is a **development exception** to `design.md` §7 / HOME-02 ("real chapter photography only, no stock"), now noted in `design.md` §7 and in the plan's FA convention.
- A stand-in must be relevant to its section (students, campus, tech events, computing work) and have a licence that allows redistribution in a public repository (for example CC0 / public domain, or the Unsplash or Pexels licences, checked per file).
- Each stand-in is a row in `docs/assets-manifest.md` with status `stand-in`. The chapter replaces it with a real photo **under the same file name and crop**, so no code changes.
- Photos are downloaded by the phase that first shows them (FA convention, no placeholders). The first are expected in Phase 10 (About) and Phase 16 (Home hero). Before each download, the file name, source, licence and size are listed for the user's OK.
- Before production, Phase 45 checks that every `stand-in` row has been replaced or explicitly kept by the user.

## Consequences

- Every visual value in `src/` comes from `tokens.css`; a test fails if a raw hex, `rgb()` or default-palette class appears elsewhere.
- Frontend builds need network access to Fontshare on a clean checkout (decision 1).
- Later phases inherit the asset convention and must keep `docs/assets-manifest.md` current.
