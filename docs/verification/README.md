# Verification evidence

Each phase keeps its proof here: `docs/verification/phase-NN/` holds that phase's `report.md` and its screenshots.

## Screenshots

- Matrix: 375×812, 768×1024, 1280×800, light theme (dark mode is verified in Phase 43).
- File name: `<page>-<state>-<width>x<height>.png`, for example `home-default-375x812.png`.
- Final set: `docs/verification/phase-NN/`. Scratch captures between loop iterations: `docs/verification/.scratch/` (git-ignored).

Capture with the Playwright helper in `frontend/e2e/helpers/capture.ts` (see the root `README.md` for the commands). Nothing is written unless `CAPTURE_PHASE=NN` or `CAPTURE_SCRATCH=1` is set.

## Lighthouse

Run against a production build with `npx lighthouse http://localhost:3000 --only-categories=performance,accessibility`; no dependency is installed.

## Commit policy

The final evidence set is committed only when the user asks (RD-22).
