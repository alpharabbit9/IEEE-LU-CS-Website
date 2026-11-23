# Fonts

`GeneralSans-Variable.woff2` is **not committed**. `npm run dev` and `npm run build` fetch it from Fontshare through `scripts/fetch-fonts.mjs` and verify its checksum.

Why: General Sans is licensed under the ITF Free Font License. It may be self-hosted on our own website, but the licence forbids redistributing the font files through a repository, and this repository is public.

To fetch it by hand, run `npm run fonts` from `frontend/`.
