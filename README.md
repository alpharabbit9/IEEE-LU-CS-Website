# IEEE CS LU SB Chapter Website

Website, archive and member system of the IEEE Computer Society Leading University Student Branch Chapter.

Two independent npm packages (ADR 0001): `backend/` (NestJS + Prisma) and `frontend/` (Next.js). Requirements, architecture and the phased plan are in `prd.md`, `Architecture.md`, `TechStack.md`, `schema.md`, `design.md` and `plan.md`; engineering rules are in `AGENTS.md`.

## Prerequisites

- Node 24 (see `.nvmrc`) and npm
- A reachable PostgreSQL database and its connection URL. The current progress record identifies Neon databases for development and tests; see `DevelopmentStatus.md` and the recorded ADRs. Do not assume a local database or Docker Compose unless you intentionally configure one.

## First-time setup

1. Backend: copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to the approved development PostgreSQL database. Set `backend/.env.test` to the separate test database URL; `.env.test` wins over `.env` when tests run. Never point integration tests at production data. The current progress record identifies Neon for development and test databases; use the actual connection values supplied through your environment rather than committing credentials.
2. Frontend: copy `frontend/.env.example` to `frontend/.env.local`.
3. Install each package:

   ```bash
   cd backend && npm ci
   ```

   ```bash
   cd frontend && npm ci
   ```

`.env` files are git-ignored and must never be committed.

## Run

| What | Command (inside the package folder) | URL |
|---|---|---|
| Backend (watch mode) | `npm run start:dev` | http://localhost:4000/api/v1/health |
| API docs (not in production) | | http://localhost:4000/api/docs |
| Frontend | `npm run dev` | http://localhost:3000 |

The frontend reads the backend through `API_BASE_URL` on the server. The backend accepts browser calls only from `FRONTEND_ORIGIN` (CORS).

## Validation

During a phase, follow `AGENTS.md` and `plan.md` testing strategy: run focused checks for changed behavior and the applicable phase gate. Do not run every package suite for unrelated changes.

For a deliberate full local validation or release check, run these in each package, in this order, matching CI (`.github/workflows/ci.yml`):

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

The backend also runs `npm run prisma:validate`. Backend integration tests use the PostgreSQL from `DATABASE_URL`.

## Human visual review

Visual assessment is performed by the project owner, not Claude Code. For UI phases, Claude provides the route(s), prerequisites, and a concise review checklist. Screenshot capture or screenshot comparison is not part of the automated phase workflow. Automated Playwright functional/E2E tests, axe, and Lighthouse checks remain where required by the active phase.

## Repository layout

```text
backend/    NestJS API, Prisma (prisma/), tests (src/**/*.spec.ts and test/)
frontend/   Next.js app (src/), unit tests next to the code, Playwright in e2e/
docs/       decisions/ (ADRs), verification/ (phase reports and optional user-owned evidence)
```
