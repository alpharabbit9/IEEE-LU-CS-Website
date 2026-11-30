# 0001 — Phase 00 foundation decisions

- **Status:** Accepted, 2026-09-30 (answers given by the user at the Phase 00 blocking gate)
- **Scope:** repository layout, local database, test tooling, runtime and package versions
- **Source:** `plan.md` Phase 00, RD-01, RD-05, RD-07, RD-14, RD-22

## Decisions

### 1. RD-01 — two independent npm packages (approved)

`backend/` and `frontend/` each have their own `package.json` and `package-lock.json`. There is no workspace tooling, no pnpm, no turborepo. Install with `npm ci` inside each folder.

### 2. RD-07 — local PostgreSQL instead of Docker Compose (approved with a change)

The plan proposed a `docker-compose.yml`. The user chose **a locally installed PostgreSQL** instead, so the repository has **no `docker-compose.yml`**.

- Local development and integration tests use the developer's own PostgreSQL server (version 18 today) through `DATABASE_URL` in `backend/.env` and `backend/.env.test`.
- Use two databases, for example `ieee_lu_cs_dev` and `ieee_lu_cs_test`, so tests never touch development data.
- CI runs a `postgres` service container (`.github/workflows/ci.yml`).
- The plan's acceptance line "`docker compose up -d`" is satisfied as "a local PostgreSQL is reachable through `DATABASE_URL`".
- Trade-off to revisit at handover (Phase 46): a new committee member must install PostgreSQL by hand; a Compose file would remove that step.

### 3. RD-14 — test tooling beyond the stack (approved)

React Testing Library, Playwright and axe are approved as dev dependencies.

- Installed now: `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@playwright/test`.
- Installed at first use (Phase 01, the first page that needs them): `@axe-core/playwright`, `@testing-library/user-event`. This follows the dependency policy (AGENTS.md §14).
- Playwright can use an installed browser (`PLAYWRIGHT_CHANNEL=msedge`) so no browser download is required.

### 4. Node version

Node **24** (LTS line): `.nvmrc` = `24`, `engines.node` = `>=24.0.0 <25` in both packages, CI reads `.nvmrc`. The Nest CLI's dev-only `@angular-devkit` packages ask for Node ≥ 24.15; older 24.x only prints an `EBADENGINE` warning.

### 5. Prisma 7 with the PostgreSQL driver adapter (approved exception to TechStack.md)

Prisma 7 cannot create a client without a driver adapter. `@prisma/adapter-pg` (and its dependency `pg`) are added although `TechStack.md` does not name them.

- `prisma`, `@prisma/client` and `@prisma/adapter-pg` are pinned to the exact same version (7.10.0) and must be upgraded together.
- The npm `latest` tag of `prisma` currently points at an 8.0 release candidate; do not upgrade by `@latest`.
- The connection URL lives in `backend/prisma.config.ts` (Prisma 7), not in `schema.prisma`.
- The generated client goes to `backend/src/generated/prisma` (git-ignored) and is produced by `postinstall` and `prebuild`.

### 6. Versions forced by the current ecosystem (recorded, not asked)

| Area | Choice | Why |
|---|---|---|
| NestJS 12 | ESM-only packages (`"type": "module"`, `.js` import specifiers) | Current major |
| Backend tests | Jest 30 + ts-jest in ESM mode (`node --experimental-vm-modules`) and Supertest | `AGENTS.md`/TechStack §46 require Jest; Nest 12's own template ships Vitest and oxlint, which we did not adopt |
| Backend lint | ESLint 10 + typescript-eslint, plus Prettier | Plan requires ESLint + Prettier |
| Backend TypeScript | 6.x | `@nestjs/swagger` and `typescript-eslint` do not yet accept TypeScript 7 |
| Frontend | Next 16, React 19, Tailwind 4, TypeScript 5 | `create-next-app` defaults |
| Frontend lint | ESLint 9 | `eslint-config-next` bundles `eslint-plugin-react`, which fails under ESLint 10 |
| Line endings | `.gitattributes` forces LF | Windows development, Linux CI; keeps Prettier and diffs stable |

### 7. Applied as proposed, awaiting explicit approval

These were not among the blocking questions, so they are applied as written in the plan. Tell me if you want either changed.

- **RD-05:** backend modules follow Architecture §16–17, frontend follows Architecture §9; extra features are added when first needed. Phase 00 adds only `common/{config,database,errors,filters,health,logging,validation}` in the backend.
- **RD-22:** verification evidence lives in `docs/verification/phase-NN/`; scratch captures in the git-ignored `docs/verification/.scratch/`; Lighthouse through `npx`.

## Consequences

- Every developer and CI job uses the same Node major and LF line endings.
- Backend tests need a reachable PostgreSQL; only pure unit tests run without one.
- Changing any pinned Prisma package means changing all three.
