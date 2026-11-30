# IEEE CS LU SB Chapter Website — Development Plan

> **Status of this file:** authoritative phased development plan, maintained as implementation progresses.
> **How to use it:** the user runs one phase at a time by saying **"Proceed to Phase NN"**. Read `AGENTS.md`, the current progress state, this file’s active phase block, and only the matching row in `PhaseContextMap.md`. Do not read or work on other phases.
> **Labels used throughout** (per the planning brief):
> **[Documented]** stated in a source document · **[Existing]** already in the repo · **[Dependency]** technical dependency · **[Recommended decision RD-nn]** proposed by this plan, needs approval when its phase starts · **[Needs clarification NC-nn]** not determinable from the documents.

---

## Phase Tracker

**Current acceptance state:** Phases 00–02 have implementation/verification activity recorded in `DevelopmentStatus.md`, but none is marked user-accepted in the supplied status record. They therefore remain `In progress`; Phase 00 also lacks its completion report. Do not infer acceptance from historical test results.

Update only the **Status** column as work proceeds. `Complete` means the user has accepted the phase; implementation/test completion alone remains `In progress`. Keep this tracker synchronized with `DevelopmentStatus.md`.

| # | Phase | Status |
|---|---|---|
| 00 | Project Foundation & Document Reconciliation | In progress |
| 01 | Design System & App Shell | In progress |
| 02 | Database Foundation | In progress |
| 03 | Access Control & Auth Backend | In progress |
| 04 | Auth Frontend & Integration | In progress |
| 05 | Dashboard Shell & Route Protection | In progress |
| 06 | Admin Accounts & Role Assignment | In progress |
| 07 | Audit Log Viewer | In progress |
| 08 | Site Settings & Navigation — Backend | In progress |
| 09 | Site Settings & Navigation — Dashboard, Header & Footer | In progress |
| 10 | About Page | Not started |
| 11 | Sponsors & Collaborations — Backend & Storage Foundation | Not started |
| 12 | Sponsors & Collaborations — Frontend | Not started |
| 13 | Contact Form & Email Service | Not started |
| 14 | Join Applications — Backend | Not started |
| 15 | Join Applications — Frontend & Integration | Not started |
| 16 | Home Page, Part 1 | Not started |
| 17 | Members — Backend | Not started |
| 18 | Members — Admin Dashboard UI | Not started |
| 19 | Members — Public Directory, Profile & /me | Not started |
| 20 | Events — Backend Core | Not started |
| 21 | Events — Frontend Core | Not started |
| 22 | Event Registration — Backend | Not started |
| 23 | Event Registration — Frontend & Integration | Not started |
| 24 | Event Participation | Not started |
| 25 | Organization — Backend | Not started |
| 26 | Organization — Dashboard UI | Not started |
| 27 | Organization — Public Pages & Member Journey | Not started |
| 28 | Moderation & Achievements — Backend | Not started |
| 29 | Moderation & Achievements — Frontend & Integration | Not started |
| 30 | Certificates — Backend | Not started |
| 31 | Certificates — Dashboard UI | Not started |
| 32 | Certificates — Public Verification & Member Certificates | Not started |
| 33 | Posts — Backend | Not started |
| 34 | Posts — Frontend & Integration | Not started |
| 35 | Projects / Innovations | Not started |
| 36 | Publications | Not started |
| 37 | Gallery — Backend | Not started |
| 38 | Gallery — Frontend & Integration | Not started |
| 39 | History Timeline | Not started |
| 40 | Statistics & Impact Numbers | Not started |
| 41 | Home & Dashboard Overview Completion | Not started |
| 42 | SEO | Not started |
| 43 | Dark Mode | Not started |
| 44 | Accessibility & Performance Sweep | Not started |
| 45 | Observability & Deployment | Not started |
| 46 | Backups, Ownership & Handover | Not started |

---

## 1. Project Overview

[Documented] The site is the **permanent digital home and historical record** of the IEEE Computer Society Leading University Student Branch Chapter. It is three things at once:

1. A **public face**: what the chapter is, what it does, how to join.
2. An **archive**: events, achievements, publications, photos, projects and leadership history that survive committee turnover.
3. A **member system**: each profile and its "journey" are *generated from real records* (positions, event participation, achievements, certificates, projects, publications, posts), not hand-written.

Roles (permissions): Visitor, Member, Department Admin (scoped by content domain, stored as data), Executive Admin, Super Admin. Membership status (Applicant / Active / Alumni / Inactive) is a **separate concept** and is never merged with role.

Scale target: about 1,000 users, multi-year retention, mobile-first, WCAG 2.1 AA, LCP under 2.5 s.

Non-goals for v1: payments, chat, mobile apps, multi-chapter, IEEE membership API sync, newsletter engine (PRD NG-01..06). Comments on posts are out of scope unless PRD Q-06 changes.

## 2. Source Documents

Hierarchy (Architecture §95; `schema.md` wins on database structure per Architecture §22):

`prd.md` (what to build) · `Architecture.md` (boundaries and responsibilities) · `TechStack.md` (technology and package constraints) · `schema.md` (database contract; wins for database structure) · `design.md` (visual tokens and components; source of truth for UI, PRD NFR-10). `PhaseContextMap.md` indexes relevant sections; it is not an authority source.

| File in repo | Referred to in the brief as | Role |
|---|---|---|
| `prd.md` (v0.1 draft, 2026-09-14) | `PRD.md` | Requirements with IDs, permission matrix, IA, PRD build plan, 14 open questions |
| `Architecture.md` (added 2026-09-30) | `Architecture.md` | System boundaries, module maps, workflows, security, testing, phases |
| `TechStack.md` | `tech stack.md` | Stack, 30 implementation rules, dependency groups |
| `schema.md` | `schema.md` | Tables, constraints, indexes, privacy, migration suggestions |
| `design.md` (v0.3) | `design.md` | Color/type/spacing/motion tokens, components, homepage composition |

Note: filenames on disk are case-sensitive on Linux CI. Always use the exact names above (`prd.md`, `TechStack.md`) in code, scripts and docs. Architecture §91/§95 refer to `PRD.md`; that means `prd.md`.

## 3. Current Repository Assessment

[Existing] Verified 2026-09-30:

| Area | State |
|---|---|
| Git | `main`, one commit ("git connect"), remote `alpharabbit9/IEEE-LU-CS-Website`. `Architecture.md` is untracked. |
| Frontend | `frontend/` exists and is **empty**. No Next.js, no `package.json`. |
| Backend | `backend/` exists and is **empty**. No NestJS, no Prisma, no migrations. |
| Database code | None. |
| Auth code | None. No Supabase project reference found in the repo. |
| Reusable components/utilities | None. |
| Config | `.gitignore` covers `.env`, `.env.local`, `node_modules/`, `dist/` only. It does not yet cover `.next/`, `coverage/`, `*.tsbuildinfo`, `.env.*`, or scratch screenshots. No `.env.example`, CI, Docker or lint config. |
| Local toolchain | Node v24.11.0, npm 11.6.1, Docker 29.5.3, psql 18.1. No pnpm/yarn. |

**Conclusion: greenfield.** Everything is built from Phase 00 onward. Nothing in the docs can be assumed to exist in code.

### Inconsistencies between documents and gaps (details and decisions in §10–§11)

1. `schema.md` `members` has **no `email`, `phone` or `student_id`**, but the PRD needs them (EVT-15, PRIV-02, PRIV-04, APP-01, APP-03). → NC-01.
2. `schema.md` assumes **Supabase RLS / `auth.users` FK**, but the stack is **Neon + Prisma** (separate DB from Supabase Auth). → RD-04 / NC-02.
3. `submissions.status` and each content table's `status` duplicate the same state; the schema's status seed lacks PUBLISHED/RESUBMITTED while the Architecture workflow shows them. → RD-09.
4. PRD phase order conflicts with **foreign-key order** (`certificates.achievement_id` → `achievements`; participation needs a member picker; journey needs achievements + certificates). → RD-02.
5. `schema.md` §52 places `audit_logs`, `site_settings`, `navigation_items`, `partners`, `applications`, `contact_messages` in the **last** migration; PRD Phases 0–1 need them first. → RD-03.
6. `TechStack.md` §13 backend layout differs from `Architecture.md` §16–17. Architecture wins. → RD-05.
7. Permission codes differ: schema lists `event.delete`, Architecture/TechStack list `event.archive`; the full catalogue is only "examples". → NC-05.
8. Three.js is "YES, selectively" in TechStack, but `design.md` §13 defers the WebGL hero. → RD-16.
9. `prd.md` and other docs contain stale cross-references (e.g. PRD "Section 12 is the build plan" is actually §15; `design.md` §11 cites "section 8" for certificates). No action needed; use requirement IDs, not section numbers.

## 4. Architecture Summary

[Documented] A **modular monolith**: Next.js (Vercel) ⇄ REST ⇄ NestJS (Railway/Render/Fly, one to be chosen) ⇄ Prisma ⇄ Neon PostgreSQL. Supabase provides Auth and Storage. Resend sends email. Sentry monitors production. GitHub is source control and CI.

Boundaries (Architecture §89):

| Owner | Responsibilities |
|---|---|
| **Next.js** | Rendering, routing, UI/UX, animation, SEO, browser interaction, client state, form UX. **No business logic.** |
| **NestJS** | Business logic, auth integration, RBAC/scope authorization, workflows, validation, API contracts, DB access, transactions, audit, notification orchestration. **The security boundary.** |
| **PostgreSQL** | Persistent state, relationships, constraints, indexes, history. Source of truth. |
| **Supabase Auth** | Authentication identity only. **No passwords in app tables.** |
| **Supabase Storage** | Binary files. DB stores metadata/paths only. |

Request pipeline (Architecture §18): middleware → security headers → authentication → authorization (role → permission → scope) → validation → thin controller → service (business rules) → Prisma → PostgreSQL.

**Auth transport (user-selected, RD-06):** Supabase session lives in HTTP-only cookies on the Next.js origin. Server Components call NestJS directly and attach the access token server-side. Browser-side TanStack Query calls go through a thin Next route handler `app/api/proxy/[...path]` that attaches the token and forwards. The browser never holds a bearer token. NestJS only validates the Supabase JWT. The proxy contains **forwarding logic only**.

State ownership (Architecture §10): server state → TanStack Query · lightweight UI state → Zustand · forms → React Hook Form + Zod · persistent data → PostgreSQL. Redux Toolkit only if justified (not planned).

**Not used initially** (TechStack §48): Redis, Kafka, RabbitMQ, Elasticsearch/OpenSearch, MongoDB, Kubernetes, microservices, GraphQL, CQRS, background-job queue.

## 5. Modular Structure

Follows `Architecture.md` §9 (frontend) and §16–17 (backend). Not the illustrative `frontend/modules/` from the brief.

```text
/
├─ AGENTS.md  CLAUDE.md  plan.md  prd.md  Architecture.md  TechStack.md  design.md  schema.md
├─ .github/workflows/ci.yml
├─ docs/
│  ├─ decisions/                 # short ADRs, created only when a decision is approved
│  ├─ verification/phase-NN/     # phase report and verification evidence
│  └─ (admin-guide, runbooks, ownership: Phase 46)
├─ backend/                      # independent npm package
│  ├─ prisma/  schema.prisma, migrations/, seed/
│  ├─ src/
│  │  ├─ main.ts  app.module.ts
│  │  ├─ common/   config/ database/(Prisma) decorators/ guards/ interceptors/ filters/ pipes/ dto/ utils/ logging/
│  │  ├─ auth/            JWT validation, principal, session endpoint, account provisioning
│  │  ├─ access-control/  roles, permissions, admin-scopes, scope evaluation
│  │  ├─ members/
│  │  ├─ organization/    sessions, teams, position-titles, positions
│  │  ├─ events/          events, event-categories, registrations, participations, speakers
│  │  ├─ content/         posts, projects, achievements, publications
│  │  ├─ submissions/     moderation core, status history, reviews
│  │  ├─ certificates/
│  │  ├─ archive/         gallery, partners, history
│  │  ├─ applications/
│  │  ├─ notifications/   email (EmailService), in-app (NotificationService)
│  │  ├─ contact/
│  │  ├─ settings/        site-settings, navigation
│  │  ├─ audit/
│  │  ├─ storage/         (not in Arch §16; RD-08)
│  │  └─ statistics/      (not in Arch §16; RD-08, Phase 40)
│  └─ test/               # Supertest integration/e2e
└─ frontend/                     # independent npm package
   ├─ e2e/                # Playwright specs + browser-flow tests
   └─ src/
      ├─ app/  (public)/  (auth)/login/  me/  dashboard/  api/proxy/[...path]/
      ├─ components/  ui/(shadcn) shared/ navigation/ sections/
      ├─ features/   auth, members, events, posts, projects, achievements, publications,
      │              certificates, gallery, applications, submissions
      │              (+ settings, partners, contact, organization, history, audit, admin-accounts
      │               added in the phase that first needs them: RD-05)
      ├─ lib/  api/(client.ts + one file per domain) auth/ storage/ validations/ utils/
      ├─ hooks/  stores/  types/  styles/(tokens.css, globals.css)
      └─ middleware.ts
```

**Rules for how new features fit (enforced in AGENTS.md):**

- A backend module owns its tables. Other modules use the owner's exported **service**, never its Prisma model directly. Modules do not import each other's controllers.
- Each backend module has: `*.module.ts`, thin controllers (public and admin separated), services, `dto/` (request **and** response DTOs), colocated `*.spec.ts`. No file above roughly 300 lines. Split by responsibility, not size alone.
- Each frontend feature keeps its own `components/`, `hooks/` (TanStack Query wrappers), Zod `schemas.ts` and local `types.ts`. Pages under `app/` stay thin and compose feature components.
- Nothing is created for a feature until the phase that ships it.

## 6. Feature Dependency Map

Hard dependencies (arrow = "must exist before"):

```text
00 Foundation ─┬─► 01 Design System
               └─► 02 DB Foundation ─► 03 Access/Auth BE ─► 04 Auth FE ─► 05 Dashboard Shell ─► 06 Admin Accounts ─► 07 Audit Viewer
                                                   │                                       │
                                                   │ createMember, slug, audit             ▼
                                                   │                        08 Settings BE ─► 09 Settings UI/Header/Footer ─► 10 About
                                                   │                                                           │
                                                   │                        11 Partners BE + Storage ─► 12 Partners FE
                                                   │                                                           │
                                                   │                        13 Contact + EmailService ─► 14 Applications BE ─► 15 Applications FE
                                                   ▼                                                           ▼
                                        17 Members BE ─► 18 Admin UI · 19 Public/me                     16 Home Part 1
                                                   │
                                                   ▼
                     20 Events BE ─► 21 Events FE ─► 22 Registration BE ─► 23 Registration FE ─► 24 Participation
                                                   │                                                  │
                                                   ▼                                                  ▼
                                     37 Gallery BE ─► 38 Gallery FE            25 Organization BE ─► 26 Dashboard UI · 27 Public + Journey
                                                                                                        │
                                            28 Moderation + Achievements BE ─► 29 FE ◄──────────────────┘ (journey source)
                                                          │
                            ┌─────────────────────────────┼────────────────────────────┐
                            ▼                             ▼                            ▼
                  30 Certificates BE ─► 31 UI ─► 32 Public   33 Posts BE ─► 34 FE        35 Projects · 36 Publications
                                                                                                  │
                                    39 History (needs events, sessions, projects, achievements, publications)
                                                                                                  ▼
                       40 Statistics ─► 41 Home/Overview completion ─► 42 SEO ─► 43 Dark mode ─► 44 A11y/Perf ─► 45 Deploy ─► 46 Handover
```

Dependency notes:

- **Auth chain:** `02 → 03 → 04 → 05 → 06`. Nothing protected can be built before 03.
- **Provisioning:** `createMember` + slug generation (03) and `provisionAccount` (06) are reused by Applications approval (14) and Members (17). They are written once.
- **Member picker:** Participation (24) needs an admin member search from Members (17). This is why Members precede Events.
- **Journey sources are added incrementally:** positions + participations (25), achievements (source 28, rendered 29), certificates (source 30, rendered 32). It is never a stored field (DATA-03).
- **Certificates** need participations (24) and achievements (28).
- **`achievements.project_id`** is added in Phase 35 when `projects` exists (additive nullable column).
- **History** references real records, so it comes after all of them.
- **No circular dependencies.** If one appears during a phase, stop and report; do not invent a workaround.

### 6.1 Development strategy

- **Vertical slices, one at a time.** Each feature is built backend first, then frontend and integration, then verified, before the next begins. Large features are split into a *Backend* phase and a *Frontend & Integration* phase. Small ones are a single *B+F* phase. Nothing is built "for later".
- **Order follows real dependencies, not the PRD's list** (RD-02). Auth chain first, then the public site, then Members (a prerequisite of events and positions), Events, Organization and the journey, Moderation with Achievements, Certificates, the remaining content types, Archive, then cross-cutting completion (statistics, SEO, dark mode, sweeps, deployment, handover).
- **Incremental surfaces (RD-11).** Home sections, dashboard Overview widgets, profile sections, navigation entries and footer links are each delivered by the phase that owns their data, always with an empty state. The Home page is therefore *complete* only at Phase 41.
- **Journey (RD-18).** Composed from sources added phase by phase. Never stored.
- **Every phase** follows the bounded development and verification process (§8) and ends with a completion report and a STOP. The next phase starts only on an explicit user instruction.
- **Phase sizing** keeps each phase inside one context window: one feature, a bounded file set, and only the docs sections it cites.

### 6.2 Mapping to the PRD / Architecture phases

| PRD Phase | Delivered by | PRD gate closes at |
|---|---|---|
| 0 — Foundations | Phases 00–07 | Phase 06 (Super Admin creates a restricted admin; Member blocked; migrations clean from zero) |
| 1 — Public site | Phases 08–16 (Home Part 1), with stats and final Home in 40–41 | Phase 16 for existing sections; Phase 41 for the complete Home |
| 2 — Events | Phases 20–24 (Members Core moved earlier: 17–19) | Phase 24 |
| 3 — Members, positions, profiles | Phases 17–19 (members) and 25–27 (organization, journey) | Phase 27 |
| 4 — Certificates | Phases 30–32, placed **after** Achievements (28–29) | Phase 32 |
| 5 — Member content | Phases 28–29, 33–36 | Phase 36 |
| 6 — Archive and polish | Phases 37–39 (gallery, history), 42–46 (SEO, dark mode, sweep, deployment, handover); public achievements/innovations/publications pages ship with their content phases | Phase 46 |

---

## 7. Development Phases

### 7.0 Conventions shared by every phase

Every phase block below states its own scope. These shared definitions keep each block short. They apply to **every** phase unless the block says otherwise.

**Phase Gate (PG)** — implementation is complete only when all applicable items pass:

1. Every acceptance criterion in the active phase block is met.
2. Lint, typecheck, relevant tests and production build pass for each affected package as applicable. Use the change-impact matrix in §8.3; do not automatically run every repository test or rebuild unaffected packages.
3. If database schema, migration or seed behavior changed: the relevant migration/schema checks pass; migration-from-empty and seed-idempotency checks are required for phases that introduce or change those behaviors.
4. New or changed endpoints are represented in Swagger with the applicable request/response DTOs and error codes.
5. Required security, authorization, privacy, data-integrity, integration and accessibility tests relevant to the changed behavior pass.
6. The requirement-traceability table (PRD IDs → concrete evidence) in the completion report is filled in.
7. The completion report (§8.5) is produced. Then **STOP** and wait for the user.

The phase gate is risk-based, not a blanket full-suite run. Targeted checks are the default. Run broader affected-package regression tests when shared infrastructure, cross-module contracts, authorization boundaries, persistence invariants or another concrete high-risk surface changes. Comprehensive repository-wide regression belongs to designated release/integration milestones.

**Human visual review** is performed by the user, not Claude Code. UI phases must provide a route and concise review checklist; record review as pending until the user responds. Screenshot capture and screenshot assessment are not Claude phase gates. See `AGENTS.md` §13.

**Backend Test Baseline (BT)** for each new endpoint: cover only the conditions that apply to its exposure and behavior — DTO validation rejects invalid input (400 + stable error envelope); protected endpoints enforce authentication (401), role/permission (403 `INSUFFICIENT_PERMISSION`) and applicable Department Admin scope (403 `RESOURCE_OUTSIDE_ADMIN_SCOPE`); auditable actions write an audit row (ROLE-03); public DTOs exclude private/internal fields and raw Prisma objects. Persistence integration tests use a real Postgres test database, not mocks.

**Frontend Test Baseline (FT)**: test the changed user-facing behavior and applicable form validation, loading/error/empty states, keyboard operation and accessible names/labels. Use axe/Playwright where the route or interaction is new or materially changed. UI permission hiding is UX only; backend tests prove real enforcement.

**Frontend Asset Convention (FA)** — added at the user's request (RD-23); applies to every phase that ships static images, icons, SVGs or logos:

- **Location.** `frontend/public/assets/<section>/<file>`, served as `/assets/<section>/<file>`. One dedicated sub-folder per Home section or page that uses the file: `brand/` (chapter logo, IEEE marks, favicon), `home/`, `about/`, `join/`, `contact/`, `events/`, `members/`, `gallery/`, `history/`, and `shared/` for art used by more than one page (empty states, patterns). The phase that first needs a file creates its sub-folder; there are no empty folders and no files for later phases (RD-11, no placeholders).
- **Scope of the rule.** Only static, build-time assets. Anything uploaded through the dashboard (partner logos, member photos, event banners, gallery images) lives in Supabase Storage, never in the repo.
- **Relevance.** Every asset must visibly relate to the chapter or to the section it appears in (student gatherings, workshops, hackathons, computing and IEEE themes). No generic filler. Each image gets meaningful `alt` text (purely decorative ones `alt=""`), and the user checks each image for relevance, crop (`design.md` §7: hero 21:9, card 16:9, member 1:1) and quality during human visual review.
- **Icons and SVG.** `lucide-react` (already in the stack) is the default icon source: nothing to download. Downloaded or hand-authored SVG is only for marks Lucide does not have: logos, the Home network motif, empty-state art. Repository SVGs are reviewed by hand (no scripts, no external references).
- **Downloading.** Before any download the phase lists each file (name, source URL, licence, size) and waits for the user's OK in chat, one approval per phase. A licence must allow redistribution in a **public** repository. The General Sans font is the cautionary case (RD-15: fetched at build, never committed).
- **Manifest.** Every file is recorded in `docs/assets-manifest.md`: path, section, source URL or "supplied by the chapter", licence, credit, date added, size, `alt` text, and why it is relevant.
- **Photographs.** `design.md` §7 and HOME-02 ask for real chapter photography. **Development exception (NC-21, answered 2026-10-02):** until the chapter supplies its own photos, a phase may use relevant downloaded photographs as **stand-ins**. Each stand-in shows students, a campus, a tech event or computing work that fits its section; its licence allows redistribution in a public repository; and its manifest row has status `stand-in`. The user replaces stand-ins with chapter photos over time, keeping the file name and crop so no code changes. No stand-in reaches production unnoticed (Phase 45 check).
- **Delivery.** `next/image` with explicit dimensions (no layout shift), lazy-loaded below the fold, optimised formats, kebab-case descriptive file names.

**Standing gates** (apply whenever a phase touches the named surface):

- Home is touched → Lighthouse performance **and** accessibility ≥ 90 on `/` (production build).
- Any new public page → WCAG 2.1 AA checks (semantic HTML, alt text, keyboard, contrast), per-page `<title>`/description metadata.
- Any motion → `prefers-reduced-motion` respected (`design.md` §8).
- Any new table or list → empty state (HOME-14, MEM-14) and pagination when the list can grow.
- Any new public page → its `navigation_items` row is seeded **in this phase** (nav rule, RD-11).
- Any static image, icon, SVG or logo shipped → the Frontend Asset Convention (FA): per-section folder, manifest entry, approved download, relevant `alt` text.

**Not-yet-decided items** are gates: if a phase depends on an unresolved `[NC-nn]`, the phase **starts by asking the user**, records the answer as an ADR in `docs/decisions/`, and only then implements.

---

### Phase 00 — Project Foundation & Document Reconciliation

- **Feature/page:** repository and tooling foundation (no product feature).
- **Objective:** a clean, reproducible skeleton for both packages, with tooling, CI and the approved decisions recorded, and no domain code.
- **Dependencies / why here:** none. Everything else depends on it.
- **Decisions:** RD-01 (two independent npm packages), RD-07 (original Docker Compose proposal; the implementation record says the user-approved ADR 0001 variant uses manually provisioned PostgreSQL instead), RD-14 (Playwright + axe as dev dependencies), and the Node version pin. Follow the recorded ADR 0001 implementation decision; do not reintroduce Docker Compose unless the user changes that decision. Neon/Supabase project readiness (NC-03) is *not* needed yet.
- **Scope**
  - Backend skeleton (NestJS): validated env config (fail fast), global `ValidationPipe` (whitelist, forbid unknown, transform), Helmet, CORS restricted to `FRONTEND_ORIGIN`, global default throttler, global exception filter with a stable error envelope (Architecture §48), request-id + structured JSON logging (no secrets), `/api` prefix with URI version `v1`, Swagger at `/api/docs` (non-production), `GET /api/v1/health` (app + DB ping), Prisma installed with datasource/generator only (no models), `PrismaService` in `common/database/`, Jest + Supertest, ESLint + Prettier.
  - Frontend skeleton (Next.js, App Router, TypeScript, Tailwind, `src/`): boilerplate removed, minimal root layout, an empty `<main>` at `/` (Home is built incrementally; this is not a placeholder page), env validation (`NEXT_PUBLIC_*` only for browser-safe values), Jest via `next/jest` + React Testing Library, Playwright configuration for automated functional/E2E tests (no screenshot-capture helper), ESLint.
  - Repo: extend `.gitignore` (`.next/`, `coverage/`, `*.tsbuildinfo`, `.env.*` except `.env.example`, `docs/verification/.scratch/`, `playwright-report/`, `test-results/`); `.env.example` per package (names only; Supabase/Resend/Sentry variables are added by the phase that first uses them); PostgreSQL connection setup documented through environment variables (no Docker Compose under the recorded ADR 0001 variant); `.github/workflows/ci.yml` (install → lint → typecheck → test → build → `prisma validate`, with a PostgreSQL service); short root `README.md` (how to run); `docs/decisions/0001-*.md` recording approved RD-nn decisions; `docs/verification/` directory convention.
- **Out of scope:** any domain module, Prisma models, migrations, auth, design tokens, shadcn components, TanStack Query, Zustand, Supabase/Resend/Sentry SDKs. (Installed later, per the dependency policy.)
- **Backend tasks:** as scope. **Frontend tasks:** as scope.
- **Integration tasks:** frontend can reach `GET /api/v1/health` server-side using `API_BASE_URL`; CORS/origin config documented.
- **Testing tasks:** Supertest: health 200 with DB status; unknown route returns the standard 404 envelope; invalid body returns the 400 envelope; env validation fails fast when a required variable is missing; default throttle returns 429 when exceeded. Frontend smoke render test. Full CI script passes from a clean clone (`npm ci`).
- **Human visual review (user-run; no Claude screenshot capture/assessment):** open `/` at the relevant responsive sizes and confirm the empty shell renders without console errors. Screenshot evidence is optional and user-owned; it is not part of the Playwright pipeline or phase gate.
- **Acceptance criteria:** fresh clone → `npm ci` (both) → configure a reachable PostgreSQL `DATABASE_URL` for the selected environment → backend and frontend start; health returns 200 with `db: up`; `/api/docs` is available in dev and disabled in production mode; CI-equivalent local run is green; `.env` files are ignored and `.env.example` documents every variable; ADR recorded; no domain code or DB models exist.
- **Files/modules affected:** `backend/**`, `frontend/**`, root config files, `docs/decisions/`, `README.md`, `.gitignore`, `.github/`.
- **Must not touch:** the five source documents (`prd.md`, `Architecture.md`, `TechStack.md`, `design.md`, `schema.md`).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 01.

---

### Phase 01 — Design System & App Shell

- **Feature/page:** design tokens + the real root layout (the future Home route's shell).
- **Objective:** every visual value comes from a token; the shell renders correctly and accessibly in light theme, with dark values already defined.
- **Dependencies / why here:** Phase 00. All UI depends on tokens (NFR-10).
- **Blocking decisions:** RD-15 (Neue Montreal licensed webfont vs self-hosted General Sans, per `design.md` §3) · NC-04 (chapter logo file; IEEE branding rules Q-11). If no logo file exists, use a text wordmark and record it as a tracked follow-up in the report.
- **Scope**
  - `styles/tokens.css`: one CSS custom property per token in `design.md` §2–5, **light and dark values both defined** (`design.md` §12), plus motion tokens (§8). Tailwind theme extension mapped to the tokens (no raw hex in components).
  - Font via `next/font/local` (`display: swap`); type scale (Display … Caption, desktop and mobile sizes, §3).
  - Global styles: focus ring (2px `text-primary`, 2px offset, never removed), `prefers-reduced-motion` reset, base `bg-page`/`text-primary`.
  - shadcn/ui initialised and configured to the tokens (`cn` utility, config). **No components are added yet**; each later phase adds only the components it uses.
  - Root layout: `<html lang="en">`, skip-to-content link, header (chapter logo only, no links: nothing exists to link to), `<main id>`, minimal footer (copyright line from the chapter name; no links yet).
  - **Assets (FA):** the chapter logo supplied by the user lives in `frontend/public/assets/brand/` and is the first entry of `docs/assets-manifest.md`. No other image is needed in this phase. The favicon is added once the IEEE branding rules (Q-11) are confirmed.
- **Out of scope:** nav links, Login button, hamburger/drawer, dark-mode toggle (Phase 43), any shadcn component, TanStack Query, Zustand, Framer Motion, Home content.
- **Backend tasks:** none.
- **Frontend tasks:** as scope.
- **Integration tasks:** none.
- **Testing tasks:** Jest test asserting every token named in `design.md` §2–5 exists for light and dark; a contrast test computing WCAG ratios for the documented token pairs (`design.md` §10: body ≥ 4.5, large/UI ≥ 3, both modes); a lint check that no raw hex color appears outside `tokens.css`; layout render test (skip link first in tab order); axe run on `/`.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/` at the relevant responsive sizes: default; skip link focused; keyboard focus ring visible on the skip link; reduced-motion emulation. Compare background `#F7EAE2`, text `#161316`, type sizes, spacing and radius with `design.md`.
- **Acceptance criteria:** all tokens present in both modes; no raw hex outside tokens; contrast tests pass; font loads without layout shift; skip link works; focus ring visible; Lighthouse accessibility ≥ 90 on `/`.
- **Files/modules affected:** `frontend/src/styles/`, `frontend/src/app/layout.tsx`, `frontend/src/components/shared/` (header/footer shell only), `tailwind` config, `components.json`, `frontend/public/assets/brand/`, `docs/assets-manifest.md`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 02.

---

### Phase 02 — Database Foundation

- **Feature/page:** identity, membership status, RBAC and audit tables (schema Migration 001 plus `audit_logs`).
- **Objective:** a correct, migratable foundation schema with deterministic seeds. No endpoints.
- **Dependencies / why here:** Phase 00. Authorization (Phase 03) cannot exist without these tables.
- **Blocking decisions:** NC-01 (add `email`, `phone`, `student_id` to `members`? Architecture Change Protocol, Architecture §91) · NC-02 / RD-04 (no RLS, no `users` table, `user_id` columns are plain UUIDs with no cross-DB foreign key) · RD-03 (migrations land per phase).
- **Scope**
  - Prisma models (singular PascalCase, `@@map` to plural snake_case tables, schema §48): `Member`, `MembershipStatus`, `MembershipStatusHistory`, `Role`, `Permission`, `RolePermission`, `UserRole`, `ContentDomain`, `AdminScope`, `AuditLog`.
  - Conventions from schema §4–6, §29–32: UUID PKs (`gen_random_uuid()`), `TIMESTAMPTZ`, `created_at`/`updated_at`/`deleted_at`, explicit FKs with deliberate delete rules (RESTRICT for history), CHECK constraints, only the indexes in scope.
  - `members` per schema §7.1 (plus the NC-01 outcome); `user_id` UUID UNIQUE NULL with **no FK**; no `position` column ever.
  - Migration `0001_foundation`; idempotent seed: 4 roles, 4 membership statuses, the 9 content domains (schema §8.5). Permissions and role→permission rows are seeded **by the phase that introduces the guarded endpoint** (RD-10), derived from the PRD §3.4 matrix. No fake members.
- **Out of scope:** every other table (events, positions, settings, partners…), DB views, RLS, HTTP endpoints, auth logic, seed members.
- **Backend tasks:** as scope; seed runner script; test-DB reset script.
- **Frontend tasks:** none. **Integration tasks:** none.
- **Testing tasks:** migrate an empty DB → seed twice → assert counts; constraint tests (unique `slug`, unique `user_id`, FK RESTRICT prevents deleting a referenced status/role, CHECK constraints); `prisma migrate diff` shows no drift; `prisma validate` in CI.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A (no UI). Evidence: migration log and `psql \d` output for the new tables in the report.
- **Acceptance criteria:** schema matches `schema.md` §7–8 and §23 plus the recorded NC-01 outcome; migration applies from zero; seed idempotent; no table outside scope exists; ADR for NC-01/NC-02 recorded.
- **Files/modules affected:** `backend/prisma/**`, `backend/src/common/database/`.
- **Must not touch:** `frontend/**`, any source document.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 03.

---

### Phase 03 — Access Control & Auth Backend

- **Feature/page:** authentication validation, RBAC, department scoping, audit service. Backend only.
- **Objective:** every request can be authenticated, its principal resolved from the database, and authorization (role → permission → scope) enforced server-side (ROLE-01, ROLE-02, ROLE-03).
- **Dependencies / why here:** Phase 02 tables. Every protected feature depends on this.
- **Blocking decisions:** NC-06 (how the Supabase project signs JWTs: asymmetric JWKS vs shared secret; needs `SUPABASE_URL` and, if applicable, the JWT secret in `backend/.env`) · RD-12 (API conventions: public reads by slug, admin under `/api/v1/admin/*`, self-service under `/api/v1/me/*`; confirm) · RD-13 (bootstrap uses a pre-created Supabase user id, no Supabase admin API yet).
- **Scope**
  - `auth/`: global `JwtAuthGuard` with a `@Public()` opt-out; Supabase JWT verification (signature, issuer, audience, expiry); principal resolution `sub` → `members.user_id` → `user_roles` → `role_permissions` → `admin_scopes`, always from the DB (any role claim inside the JWT is ignored).
  - `access-control/`: `@RequirePermission()` + `PermissionsGuard`; `ScopeService` (Department Admin: does this resource fall inside the admin's content domains?); reusable policy "Executive Admin cannot manage Super Admin" (Architecture §82); error codes `UNAUTHENTICATED`, `INSUFFICIENT_PERMISSION`, `RESOURCE_OUTSIDE_ADMIN_SCOPE`.
  - `audit/`: `AuditService.record()` (append-only; no update/delete API), usable inside a Prisma transaction; action names from schema §23.
  - `members/` (internal only, no controller): `MembersService.createMember()` including slug generation (IA-01: unique, derived from the name, numeric suffix on collision, immutable).
  - `GET /api/v1/me/session` → `SessionDto` (member basics, role codes, permission codes, scopes).
  - Script `bootstrap:super-admin`: creates the first member + `SUPER_ADMIN` role from env (`BOOTSTRAP_SUPER_ADMIN_USER_ID`, name, email). Never a hardcoded admin email (TechStack rule 9).
  - Swagger bearer-auth documentation.
- **Out of scope:** login UI, Supabase admin API / invites (Phase 06), any admin CRUD endpoint, rate-limit presets other than the global default, settings, real Supabase project (tests sign local tokens).
- **Backend tasks:** as scope. **Frontend tasks:** none.
- **Integration tasks:** document the contract the Next proxy relies on (`Authorization: Bearer`).
- **Testing tasks (Architecture §82 Authorization):** missing/invalid/expired token → 401; Member blocked from a guarded test route; Department Admin allowed in scope and denied outside it; Executive Admin cannot manage Super Admin; Super Admin allowed; JWT role claim ignored; slug uniqueness/suffix/immutability; audit rows appended and not modifiable through the service API; bootstrap script idempotent. The guarded test routes live in `backend/test/` only and are not shipped.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A. Evidence: test output and Swagger rendering of `/me/session`.
- **Acceptance criteria:** all above tests pass; no authorization decision depends on the frontend; `SessionDto` exposes no private fields.
- **Files/modules affected:** `backend/src/{auth,access-control,audit,members(internal),common}`, `backend/prisma/seed`, `backend/src/scripts/`.
- **Must not touch:** `frontend/**`, DB schema (unless a defect is found; report it first).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 04.

---

### Phase 04 — Auth Frontend & Integration

- **Feature/page:** `/login`, `/logout`, set-password (invite landing), forgot/reset password, session handling, the Next proxy.
- **Objective:** a user can sign in and out; the session lives in HTTP-only cookies; the browser never holds a bearer token; the frontend can call NestJS securely (NFR-05).
- **Dependencies / why here:** Phase 03 (JWT validation and `/me/session`), Phase 01 (tokens).
- **Blocking decisions:** NC-03 (a Supabase **dev** project exists; `NEXT_PUBLIC_SUPABASE_URL` and anon key in `frontend/.env.local`; service-role key is backend-only) · NC-07 (login method; default email + password) · NC-08 (forgot-password included; default yes) · RD-06 details.
- **Scope**
  - Dependencies introduced now: `@supabase/supabase-js`, `@supabase/ssr`, `@tanstack/react-query`.
  - Supabase used **server-side only** (Server Actions/route handlers) so cookies can be `HttpOnly`, `SameSite=Lax`, `Secure` in production. No browser Supabase client for session handling.
  - `middleware.ts`: refresh the session; redirect signed-out users away from `/me/**` and `/dashboard/**` (UX only).
  - `(auth)/login` page: React Hook Form + Zod, loading state, error mapping (invalid credentials, rate-limited), safe post-login redirect (`next` must be same-origin).
  - Logout action; set-password page for invite/recovery links (APP-03 needs it); forgot/reset flow if NC-08 = yes.
  - `app/api/proxy/[...path]/route.ts`: allow-list of upstream prefix `/api/v1/`, attaches the token from the cookie session, forwards method/query/body, never forwards browser cookies, blocks cross-origin state-changing requests (Origin / `Sec-Fetch-Site` check), timeout. Forwarding only, no business logic.
  - `lib/api/client.ts` (server: direct with token; browser: via proxy), TanStack Query provider, `useSession()` calling `/me/session`.
  - Header: `[Login]` when signed out; `[Profile ▾]` containing only **Logout** when signed in (other items appear when their pages ship).
  - shadcn components added now: Button, Input, Label, Form, Alert (first visual verification of primitives).
- **Out of scope:** Google/IEEE-email login (NC-07), dashboard, Profile page, Join button, roles UI.
- **Backend tasks:** none expected (report any contract gap found in Phase 03).
- **Frontend tasks:** as scope. **Integration tasks:** signed-in call to `/api/proxy/v1/me/session` returns the principal; 401 → redirect to `/login?next=…`.
- **Testing tasks:** proxy unit tests (rejects non-allow-listed paths, blocks cross-site POST, attaches token, no cookie leakage, no `Set-Cookie` passthrough); RTL for the login form; Playwright E2E: login success/failure/logout, protected-route redirect, cookie attributes (`HttpOnly`, `SameSite`); FT baseline.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/login` default, validation error, invalid credentials, loading; set-password; header signed-out vs signed-in (menu open, keyboard-driven); responsive viewports. Verify primitives against `design.md` §9 (button variants/states, field states, error color).
- **Acceptance criteria:** sign-in/out works against the Supabase dev project; auth cookies are HttpOnly; no token in JS-readable storage; proxy blocks CSRF-style cross-origin mutations; open-redirect impossible; Lighthouse accessibility ≥ 90 on `/login`.
- **Files/modules affected:** `frontend/src/{app/(auth),app/api/proxy,lib/auth,lib/api,features/auth,middleware.ts,components/ui,components/navigation}`.
- **Must not touch:** `backend/**` (except recording a defect), DB.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 05.

---

### Phase 05 — Dashboard Shell & Route Protection

- **Feature/page:** `/dashboard` layout and empty Overview.
- **Objective:** admins land in a permission-aware dashboard; members are blocked (ADM-04).
- **Dependencies / why here:** Phase 04 (session). First place where "Member cannot reach any `/dashboard` route" is provable.
- **Scope**
  - `dashboard/layout.tsx` (server): fetch the principal; signed-out → `/login?next=`; signed-in without any admin role → a 403 page (no redirect loop); `noindex` metadata for `/dashboard/**`.
  - Sidebar built from a config array keyed by required permission (starts with "Overview" only; later phases append their item); mobile drawer (shadcn Sheet); first Zustand store `ui.store` (sidebar open state only).
  - `dashboard/page.tsx`: Overview with its honest empty state. Widgets are added by the phases that own the data (ADM-02).
  - shadcn added now: Sheet, DropdownMenu, Skeleton (only what the shell uses).
- **Out of scope:** any list/CRUD page, Overview widgets, admin accounts (Phase 06).
- **Backend tasks:** none. **Integration tasks:** principal → nav filtering.
- **Frontend tasks:** all items under Scope.
- **Testing tasks:** RTL: nav filtered by permission; Playwright: anonymous → login with `next`, Member → 403 page, admin → dashboard; drawer keyboard use (open, focus trap, Escape); `noindex` header/meta present.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** dashboard desktop (sidebar) and mobile (drawer closed/open), empty Overview, 403 page, loading skeleton; user reviews responsive layouts.
- **Acceptance criteria:** Member cannot render any `/dashboard/**` route; nav shows only permitted items; the shell is keyboard-operable; no indexing.
- **Files/modules affected:** `frontend/src/app/dashboard/`, `frontend/src/features/` (dashboard nav), `frontend/src/stores/ui.store.ts`.
- **Must not touch:** `backend/**`, auth internals (consume only).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 06.

---

### Phase 06 — Admin Accounts & Role Assignment

- **Feature/page:** `dashboard/settings/admins` (Super Admin only).
- **Objective:** a Super Admin can create an admin account with a restricted role and scopes. **This closes the PRD Phase 0 gate.**
- **Dependencies / why here:** Phases 03 (RBAC, `createMember`), 04 (login, set-password), 05 (shell). Needed before any scoped admin feature can be tested.
- **Scope**
  - **Backend tasks** (`auth/provisioning`, `access-control`): `provisionAccount({email, fullName, roleCode, scopes})`: Supabase Admin `inviteUserByEmail` (service-role key, backend only, `SUPABASE_SERVICE_ROLE_KEY`) → DB transaction (member via `createMember`, `user_roles`, `admin_scopes`, initial membership status + history, audit) → on transaction failure, delete the just-created Supabase user (compensation). Endpoints (`admin.manage`): list accounts with roles/scopes, create, assign/remove roles, replace scopes, `GET content-domains`. Rules: a Department Admin needs at least one scope; scopes only apply to that role; the **last Super Admin cannot be removed**; Executive Admin cannot manage admins. Permission seeds: `admin.manage` (+ mapping), PRD §3.4 admin-accounts row.
  - **Frontend tasks**: admins table (search, pagination, ADM-03), create form (RHF + Zod: name, email, role, scope multi-select), edit roles/scopes, confirmation dialogs, plain-language errors (ADM-01). Nav item visible only with `admin.manage`. shadcn added: Table, Dialog, Select, Checkbox, Badge, Sonner (toast) as needed.
- **Out of scope:** member CRUD, member picker, account deactivation, self-service role requests, audit viewer.
- **Integration tasks:** invite email received (dev) → set-password (Phase 04) → login works with the new role. In the report: a Media Department Admin (scope GALLERY) created by the Super Admin.
- **Testing tasks:** BT baseline; compensation when the DB step fails (fake Supabase client); last-Super-Admin protection; audit `ROLE_ASSIGN`/`ROLE_REMOVE` rows; E2E of the whole PRD Phase 0 gate.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** admins list (with rows/empty), create form validation, scope selector, success toast, destructive confirm, mobile layout; user reviews responsive layouts.
- **Acceptance criteria (PRD Phase 0 gate):** Super Admin logs in, sees the dashboard, creates a second admin with a restricted role; a Member account cannot reach any `/dashboard` route; migrations run clean from zero.
- **Files/modules affected:** `backend/src/{auth,access-control,audit}`, `frontend/src/{features/admin-accounts,app/dashboard/settings/admins}`.
- **Must not touch:** members CRUD, settings, other dashboard sections.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 07.

---

### Phase 07 — Audit Log Viewer

- **Feature/page:** `dashboard/audit`.
- **Objective:** Executive Admin and above can read what changed, in plain language (ADM-06, ADM-01, ROLE-03).
- **Dependencies / why here:** audit rows exist since Phase 03; the viewer also helps verify every later phase.
- **Scope**
  - **Backend tasks** (`audit`): `GET /api/v1/admin/audit-logs` (`audit.read`); filters actor, action, entity type, date range; offset pagination with total and stable ordering (`created_at DESC, id DESC`); DTO resolves the actor name and returns a computed changed-fields summary; sensitive keys redacted.
  - **Frontend tasks**: filterable table, detail drawer showing "what changed" as readable text, no raw JSON (ADM-01); nav item with `audit.read`; Overview gets its first widget "Recent activity" (ADM-02).
- **Out of scope:** export, audit editing/deleting, retention jobs.
- **Integration tasks:** audit rows written by Phases 03–06 reach the viewer through the proxy; role and scope checks are verified end to end.
- **Testing tasks:** BT baseline; Executive Admin and Super Admin can read, Department Admin and Member cannot; filters; pagination stability; redaction test.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** table populated by Phase 03–06 events, empty, filtered, detail drawer, mobile; Overview with the activity widget; user reviews responsive layouts.
- **Acceptance criteria:** a role assignment made in Phase 06 appears with a readable summary; no private data appears in the diff.
- **Files/modules affected:** `backend/src/audit`, `frontend/src/{features/audit,app/dashboard/audit,app/dashboard/page.tsx}`.
- **Must not touch:** how other modules write audit rows (consume only).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 08.

---

### Phase 08 — Site Settings & Navigation — Backend

- **Feature/page:** settings and navigation APIs (`settings/`).
- **Objective:** footer/nav links and chapter details are data, not code (FOOT-01, ADM-07), with writes audited.
- **Dependencies / why here:** Phase 03 (RBAC, audit). Header/footer (Phase 09) and every later public page's nav entry depend on it.
- **Blocking decisions:** NC-14 (footer column headings: `navigation_items.url` is not stated as nullable in `schema.md`; confirm heading rows may have no URL) · NC-05 (permission codes; `settings.manage` is documented).
- **Scope**
  - Tables `site_settings`, `navigation_items` (schema §24–25). Migration `0002_settings_navigation`.
  - Typed settings registry: a known-key list with a validator per key. Initial keys from schema §24: `chapter.name|email|address|university|location|facebook|linkedin|github`, `footer.copyright`. Keys are added by the phase that needs them.
  - `GET /api/v1/settings/public` (only whitelisted public keys, cached in-process, invalidated on write, HTTP cache headers). `GET /api/v1/navigation?location=HEADER|FOOTER` (tree; items with `required_permission` filtered server-side).
  - Admin (`settings.manage`, Super Admin): read/update settings; navigation item create/update/reorder/hide/delete. Validation: max depth 2, no cycles, URL must be a same-site path or `https://`.
  - Seeds: default `chapter.name`; navigation seed contains only **Home** (`/`) because that is the only public page that exists. Each later phase seeds its own item.
- **Out of scope:** any UI, About content, homepage settings, statistics settings, secrets in settings (never allowed).
- **Frontend tasks:** none. **Integration tasks:** document the public read contract for the frontend's server-side fetch and cache tags.
- **Backend tasks:** all items under Scope.
- **Testing tasks:** BT; public endpoint never leaks non-public keys; cache invalidated after a write; nav permission filtering; cycle/depth rejection; every write produces an audit row.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** settings and nav are editable via API by Super Admin only; Executive/Department Admin get 403; public endpoints return only public data.
- **Files/modules affected:** `backend/src/settings/**`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 09.

---

### Phase 09 — Site Settings & Navigation — Dashboard, Header & Footer

- **Feature/page:** `dashboard/settings/*`, public header and footer.
- **Objective:** a Super Admin edits a footer link or contact detail and it shows on the public site with no developer help; header/footer follow PRD §4.1 and §5.2.
- **Dependencies / why here:** Phase 08 (APIs), Phase 05 (dashboard shell).
- **Scope**
  - **Public header** rendered from `navigation_items`: desktop bar with a **More ▾** dropdown for child items, active link underlined in `primary-500`; mobile: logo + hamburger + full-screen drawer with the same structure (PRD §4.1, NFR-01). Login/Profile behaviour from Phase 04 is kept. `[Join Us]` is not shown until Phase 15.
  - **Public footer** rendered from settings + FOOTER navigation: four columns (Chapter, Explore, Community, Contact) plus base row (logos [NC-04], copyright, and Privacy Policy/Terms only when those pages exist: currently no page is defined for them, NC-14). A footer with no links degrades cleanly.
  - **Dashboard**: `settings/general` (chapter info, contact details, social links, copyright) and `settings/navigation` (add/edit/hide/reorder using accessible up/down controls, no drag-and-drop dependency; parent grouping for "More"). Super Admin only; nav items appear only with `settings.manage`.
  - Cache strategy: server fetch with tags; after a successful save, a server action revalidates the tags so public pages update without redeploy.
  - shadcn added as needed (Tabs, Textarea, Switch).
  - **Assets (FA):** footer logos (chapter, IEEE, IEEE Computer Society, Leading University) go in `public/assets/brand/`, only the ones the user supplies or approves (NC-04, Q-11); icons come from `lucide-react`.
- **Out of scope:** About content (Phase 10), homepage section toggles, statistics config, Privacy/Terms pages.
- **Backend tasks:** none. **Integration tasks:** end-to-end edit → public change visible within the revalidation path.
- **Frontend tasks:** all items under Scope.
- **Testing tasks:** FT baseline; RTL for header dropdown/drawer (keyboard, Escape, focus trap) and footer empty state; Playwright: edit a footer link → visible on `/`; non-Super-Admin cannot open settings.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** header desktop (More open), mobile drawer open/closed, active link; footer populated and empty; settings forms; nav manager; user reviews responsive layouts. Compare with `design.md` §9 (Nav) and PRD §4.1/§5.2 column lists.
- **Acceptance criteria:** FOOT-01 (links managed from settings); PRD Phase 1 gate item "edit a footer link without developer help" demonstrated; no nav link targets a page that does not exist; keyboard and screen-reader operable menus.
- **Files/modules affected:** `frontend/src/{components/navigation,features/settings,app/dashboard/settings,app/layout.tsx}`.
- **Must not touch:** `backend/**`, Auth internals.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 10.

---

### Phase 10 — About Page

- **Feature/page:** `/about` and its dashboard editor.
- **Objective:** the About page is real, editable rich text (ABT-01, ABT-02, ABT-03, ABT-05).
- **Dependencies / why here:** Phases 08–09 (settings, nav). The Home About preview (Phase 16) reads this content.
- **Blocking decisions:** NC-18 (rich-text format and editor library, e.g. Tiptap; sanitizer library: neither is in `TechStack.md`, so approval is required under the dependency policy) · NC-14 (who may edit About; default Super Admin via `settings.manage`) · NC-13 (mission, vision, objectives and "What We Do" copy).
- **Scope**
  - **Backend tasks:** `about.content` setting holding structured blocks (intro, mission, vision, objectives, nine "What We Do" cards). Server-side sanitization on write and a sanitized DTO on read; length limits. No new table (RD-20).
  - **Frontend tasks:** `/about` (intro, IEEE CS affiliation, Leading University connection, mission/vision/objectives, "What We Do" cards); dashboard `settings/about` editor with preview and save; About nav item seeded (More or header, per PRD §4.1) and footer Chapter link.
  - **Assets (FA):** relevant About imagery (the chapter at work, the Leading University connection, IEEE CS affiliation marks) in `public/assets/about/`, each with alt text and a manifest entry; an About section without an image simply renders without one.
- **Out of scope:** impact statistics on About (ABT-04, Phase 40), Home preview (Phase 16), posts editor reuse (Phase 34).
- **Integration tasks:** editor → save → sanitised public render; About content is revalidated on save so `/about` updates without a redeploy.
- **Testing tasks:** XSS payload tests (script tags, inline handlers, `javascript:` URLs) on write **and** render; BT; editor keyboard accessibility; empty content renders the page shell without broken sections.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/about` populated and empty at the relevant responsive sizes; editor in default/dirty/save-error states; cards per `design.md` §9.
- **Acceptance criteria:** ABT-01/02/03/05 met; sanitized output only; the Super Admin edits and saves without developer help.
- **Files/modules affected:** `backend/src/settings/**` (about key + sanitizer), `frontend/src/{features/settings,app/(public)/about,app/dashboard/settings/about}`.
- **Must not touch:** navigation/footer code beyond seeding the new item.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 11.

---

### Phase 11 — Sponsors & Collaborations — Backend & Storage Foundation

- **Feature/page:** `archive/partners` API and the shared `storage/` module.
- **Objective:** partners can be stored with logos, archived (never destroyed), and read publicly (SPO-01, SPO-02, SPO-04); safe file uploads exist for every later phase (NFR-06).
- **Dependencies / why here:** Phases 03, 08. Storage is first needed here (partner logos) and reused by events, members and gallery.
- **Blocking decisions:** NC-19 (how the four partner types map to `/sponsors` vs `/collaborations`; default: `INDUSTRY` → Sponsors; `COMMUNITY`, `ACADEMIC`, `TECHNICAL` → Collaborations) · NC-05 (partner permission codes) · RD-08 (new `storage` module) · new dependency `sharp` (EXIF stripping) requires approval · SVG logos disallowed unless approved (XSS risk).
- **Scope**
  - **Storage:** Supabase Storage client (service role, backend only); `StorageService.upload()` with server-generated paths, size limit, **magic-byte MIME sniffing** (never trust the client MIME or filename), EXIF/GPS stripping, `getSignedUrl()`, delete. Only the bucket needed now is created (`public-assets`); private buckets are added when first used.
  - **Partners:** `partners` table (schema §18; type is a fixed 4-value enum) incl. `is_featured`, `display_order`, dates, `deleted_at`. Migration `0003_partners`. Public read (grouped by type, past partners identified by `end_date`, soft-deleted hidden). Admin CRUD, logo upload (multipart, 2 MB, PNG/JPEG/WebP), feature toggle, reorder, archive/restore, all audited and scoped to the `SPONSORS`/`COLLABORATIONS` domains.
- **Out of scope:** `event_partners` (Phase 20), any UI, bulk/gallery uploads (Phase 37), private buckets, image variants.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the multipart contract for logo upload is documented in Swagger for Phase 12; the storage host is configured for `next/image`.
- **Testing tasks:** BT; upload rejects wrong magic bytes, oversized files, path traversal names; fixture proves GPS EXIF is removed; Department Admin scoped to SPONSORS cannot edit a COLLABORATIONS partner (if mapping confirmed); soft delete/restore audited; public DTO contains no internal fields.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A. Evidence: Swagger + test output + before/after EXIF dump.
- **Acceptance criteria:** SPO-01/02/04 API-level; uploads are validated and sanitized; no secret in the repo.
- **Files/modules affected:** `backend/src/{storage,archive/partners}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, settings/nav.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 12.

---

### Phase 12 — Sponsors & Collaborations — Frontend

- **Feature/page:** `dashboard/sponsors`, `dashboard/collaborations`, `/sponsors`, `/collaborations`.
- **Objective:** partners are manageable by non-technical admins and browsable by the public (SPO-01..04).
- **Dependencies / why here:** Phase 11.
- **Scope**
  - **Dashboard:** partner tables (search, type filter, sort, pagination: ADM-03), create/edit with logo upload preview and validation errors, featured toggle, display order, archive/restore; two nav items as in the PRD dashboard tree (filtered views of the same feature).
  - **Public:** `/sponsors` and `/collaborations` as logo rows grouped by type (`design.md` §13.8), "Past partners" section, empty states; nav and footer Community items seeded; `next/image` remote pattern for the storage host.
- **Out of scope:** Home sponsors section (Phase 16), event–partner association UI (Phase 21).
- **Backend tasks:** none. **Integration tasks:** upload through the proxy stays under the platform body limit (2 MB cap); error mapping for rejected files.
- **Frontend tasks:** all items under Scope.
- **Testing tasks:** FT baseline; Playwright: create partner with logo → appears publicly; archive → moves to Past; Department Admin scope respected in the UI (UX) and API (real).
- **Human visual review (user-run; no Claude screenshot capture/assessment):** dashboard tables (empty/populated), form validation, upload error; public pages populated, past partners, empty; user reviews responsive layouts.
- **Acceptance criteria:** SPO-01..04; images have alt text and lazy loading; no layout shift from logos.
- **Files/modules affected:** `frontend/src/{features/partners,app/dashboard/{sponsors,collaborations},app/(public)/{sponsors,collaborations}}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 13.

---

### Phase 13 — Contact Form & Email Service

- **Feature/page:** `/contact`, contact-message storage, and the shared `EmailService`.
- **Objective:** visitors can contact the chapter; messages are stored and emailed (CON-01, CON-02, CON-03).
- **Dependencies / why here:** Phase 08 (chapter email/social settings). First email consumer, so it introduces the email abstraction.
- **Blocking decisions:** NC-14 (spam-protection method; default honeypot + throttling; CAPTCHA is not in the stack and needs approval) · NC-14 (a dashboard view of messages is not in the PRD tree but the schema implies it; default: minimal list with status) · new dependency `resend` (approved by the stack) · Resend account/domain readiness (NC-03) · map embed needs the university location (CON-03 is SHOULD).
- **Scope**
  - **Backend tasks:** `notifications/email` `EmailService` over Resend (Architecture §43): centralized templates, `EMAIL_FROM`, and a dev sink (log to console/file) when no API key is set. `contact_messages` table (schema §26) + migration `0004_contact`. `POST /api/v1/contact` (public; first named throttle profile `public-write`; honeypot + minimum-fill-time; DTO length limits); store first, then email the chapter address (setting `chapter.email`); email failure is logged, not surfaced. Admin list/filter and status change NEW/READ/RESOLVED/SPAM with `handled_by/at`, audited.
  - **Frontend tasks:** `/contact` (official email, social links, location, university details from settings; contact form with success/error states; map embed if a location is provided; optional FAQ panel only if FAQ content is supplied). Contact nav (More menu) + footer Contact column link seeded. Minimal `dashboard/contact-messages` list.
- **Out of scope:** auto-replies, newsletter (NG-06), attachments, any other email type.
- **Integration tasks:** browser → proxy → `POST /contact` → database → email sink; `chapter.email` and social settings feed both the form target and the page.
- **Testing tasks:** BT; honeypot rejection; throttle returns 429; email sent to the sink with correct content; stored message escaped when shown in the dashboard; RTL/Playwright form flows.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/contact` default, validation errors, sending, success, server error, rate-limited; dashboard list; user reviews responsive layouts.
- **Acceptance criteria:** CON-01/02; a submission is persisted and the email (or sink entry) is produced; abuse is throttled; no secret committed.
- **Files/modules affected:** `backend/src/{contact,notifications/email}`, `frontend/src/{features/contact,app/(public)/contact,app/dashboard/contact-messages}`.
- **Must not touch:** settings write paths, applications.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 14.

---

### Phase 14 — Join Applications — Backend

- **Feature/page:** `applications/` API including approval.
- **Objective:** applications are captured, reviewed and, on approval, become a member with an invited account, atomically and auditably (APP-01..05).
- **Dependencies / why here:** Phase 06 (`provisionAccount`), Phase 03 (`createMember`), Phase 13 (`EmailService`).
- **Blocking decisions:** NC-01 must already be settled (application data includes email/phone/student ID which must land on the member).
- **Scope**
  - `applications` table (schema §21) + migration `0005_applications`; statuses SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED.
  - `POST /api/v1/applications` (public, `public-write` throttle, DTO validation, blocks a second open application from the same email); acknowledgement email.
  - Admin (`application.read`, `application.review`; Executive/Super Admin per PRD §3.4): list/filter/search/paginate, detail, transitions with a required note on reject. Rejected applications are retained (APP-05).
  - **Approval** (Architecture §41, §53): Supabase invite first, then one DB transaction: member (create or associate by email), membership status ACTIVE + history, `MEMBER` role, application update (`created_member_id`, reviewed_by/at), audit `APPROVE`; compensation deletes the invited auth user if the transaction fails; outcome email (APP-04).
- **Out of scope:** `/join` and dashboard UI, IEEE membership verification, bulk actions.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** Supabase invite → set-password flow (Phase 04) verified against a real dev project; outcome emails land in the sink.
- **Testing tasks:** BT; state machine (invalid transitions → 422); approval atomicity with fault injection (invite fails → nothing persisted; tx fails → compensation); duplicate-email handling; outcome emails to the sink; public response leaks nothing.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** APP-02/03/04/05 at API level; approval is all-or-nothing; audit rows present.
- **Files/modules affected:** `backend/src/{applications,auth/provisioning,members}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, contact module.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 15.

---

### Phase 15 — Join Applications — Frontend & Integration

- **Feature/page:** `/join` and `dashboard/applications`.
- **Objective:** a visitor can apply; an admin can review and approve, and the new member can sign in.
- **Dependencies / why here:** Phase 14.
- **Scope**
  - **Frontend tasks (public):** `/join` form (APP-01: name, email, phone, student ID, department, batch, optional IEEE number, interests, motivation), inline validation, success and rate-limited states, accessible errors. Nav: `[Join Us]` button in the header and More menu, footer Community link. **Assets (FA):** at most one relevant image or SVG for the page (members at a chapter event, a "why join" visual) in `public/assets/join/`; the form works without it.
  - **Frontend tasks (dashboard):** applications queue (status filters, search, pagination), detail view, actions Under Review / Approve / Reject (confirm dialogs; reject requires a note); Overview widget "Pending applications" (ADM-02).
- **Out of scope:** applicant status portal, bulk actions.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Integration tasks:** `/join` → `POST /applications` → queue → approve → invite → sign-in as the new Member, through the real proxy.
- **Testing tasks:** FT baseline; Playwright end-to-end: apply → admin approves → invite email in dev → set-password → sign in as a new Member → cannot open the dashboard.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/join` default/validation/submitting/success/error; queue populated/empty; detail; confirm dialogs; Overview widget; user reviews responsive layouts.
- **Acceptance criteria:** APP-01..05 end to end; personal data never appears in public pages; form works on mobile.
- **Files/modules affected:** `frontend/src/{features/applications,app/(public)/join,app/dashboard/applications,app/dashboard/page.tsx}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 16.

---

### Phase 16 — Home Page, Part 1

- **Feature/page:** `/` (Home), only the sections whose data exists.
- **Objective:** a real, fast, accessible Home with hero, about preview, pillars, sponsors and closing CTA. **Closes the PRD Phase 1 gate for the sections that exist.**
- **Dependencies / why here:** Phases 09, 10, 12, 15 (settings, About, partners, Join). Sections that need later data are added by their own phases (RD-11).
- **Blocking decisions:** NC-04 (real hero photography and logos) · NC-13 (hero supporting text; three pillar names and copy) · Framer Motion is introduced now (approved stack).
- **Scope (frontend composition only; no new backend)**
  - Hero (HOME-01): headline "Building the Next Generation of Computing Leaders", supporting text, `[Explore Chapter]` → `/about`, `[Join Us]` → `/join`; real photography with a subtle CSS/SVG network motif (HOME-02); motion respects `prefers-reduced-motion`.
  - About preview (HOME-03) from `about.content`; Pillars (`design.md` §13.3, grouping the nine "What We Do" items); Sponsors & collaborations by type using the featured subset (HOME-10); closing CTA with `[Join Us]` only (the `[Explore Events]` button is added in Phase 21); footer already exists (HOME-12).
  - Every section has its documented empty state (HOME-14).
  - **Assets (FA):** `public/assets/home/` holds the hero photograph (a real chapter photo, or a marked stand-in per NC-21; 21:9 crop with a fixed aspect ratio so there is no layout shift), the network-motif SVG authored for this phase, and any about-preview or closing-CTA image; pillar icons come from `lucide-react`. Sponsor logos are uploaded content, not repo assets.
- **Out of scope:** stats (HOME-04), marquee and events (Phase 21), team (Phase 27), achievements (Phase 29), posts (Phase 34), innovations (Phase 35), Three.js hero (backlog).
- **Backend tasks:** none.
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** Server Components read public settings, `about.content` and featured partners from NestJS; revalidation tags are shared with Phases 09–12.
- **Testing tasks:** RTL per section (populated/empty); Playwright Home with **zero content** and with seeded content; production build Lighthouse performance **and** accessibility ≥ 90; no CLS from the hero image.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** full page at the relevant responsive sizes populated and empty; hero crop 21:9; reduced-motion; focus order through hero CTAs; compare section order and card patterns with `design.md` §13.
- **Acceptance criteria:** HOME-01/02/03/10/11/12/14 met; Lighthouse ≥ 90; PRD Phase 1 gate items demonstrated (empty and populated Home; About and footer link edited by a non-developer).
- **Files/modules affected:** `frontend/src/{app/(public)/page.tsx,components/sections,features/*(read-only consumers)}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 17.

---

### Phase 17 — Members — Backend

- **Feature/page:** `members/` API: admin management, public directory/profile, self-service.
- **Objective:** member records are fully manageable, and public/private data are separated at the API layer (MEM-01..06, MEM-19, MEM-20, PRIV-01..05, ALU-01, ALU-02, IA-01).
- **Dependencies / why here:** Phases 03 (`createMember`), 11 (storage for photos), 14 (applications already create members). **Moved ahead of Events** because participation needs a member picker and events reference members (RD-02).
- **Blocking decisions:** NC-01 settled (contact columns exist) · NC-14 (skills/interests, member "merge", MEM-21 correction requests, PRIV-06 deactivation requests are not defined in `schema.md`; default: not built).
- **Scope**
  - `member_links` table + `pg_trgm` extension and GIN index on `full_name` (schema §29). Migration `0006_members_core`.
  - **Admin** (`member.read|update|manage`; Executive/Super Admin): list with pg_trgm name search, filters (status, batch, department), sort, offset pagination; get; create; update (including admin-controlled fields such as IEEE membership status); status change ACTIVE/INACTIVE/ALUMNI (alumni requires a date → `alumni_since`; status history; audit `STATUS_CHANGE`); soft delete/restore. Slug never changes after issue and is never reused.
  - **Public:** directory (ACTIVE only, cursor pagination, name search, batch/department filters); profile by slug (ACTIVE and ALUMNI are public; INACTIVE and deleted return 404). `PublicMemberDto` is built from an explicit select honouring `privacy_settings` toggles (email, phone, batch, bio, social links). Student ID, internal ID and admin notes are never public. Email/phone appear only if the member turned them public (PRIV-02, PRIV-04).
  - **Self:** `GET/PATCH /api/v1/me/profile` (preferred name, bio, links, privacy toggles only; unknown or protected fields → 400), photo upload to a public `member-photos` bucket.
- **Out of scope:** positions and current-position filters (Phase 25), journey, participations, achievements/certificates/projects/publications/posts profile sections (added by their phases), inviting accounts for existing members, UI.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** Swagger documents the Public / Admin / Self member DTO variants that Phases 18–19 consume.
- **Testing tasks:** BT; **private fields are absent from the public JSON** (assert on the raw response body); toggles honoured; member cannot change protected fields; slug immutable after a name change; alumni transition keeps the URL live and writes history; INACTIVE hidden; fuzzy search; cursor pagination stable; soft-deleted slug not reusable.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** the API-level parts of the PRD Phase 3 gate ("private fields absent from the API response", "alumni transition keeps the URL live").
- **Files/modules affected:** `backend/src/members/**`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, applications/provisioning code beyond consuming `MembersService`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 18.

---

### Phase 18 — Members — Admin Dashboard UI

- **Feature/page:** `dashboard/members`.
- **Objective:** non-technical admins can find, create, edit and change the status of members (ADM-01, ADM-03).
- **Dependencies / why here:** Phase 17.
- **Scope:** searchable/filterable/sortable/paginated members table; create and edit forms (admin-controlled fields included); status-change dialog (alumni requires a date); soft delete and restore with confirmation; member detail page. Nav item **Members** (`member.read`). Overview widget is not needed yet.
- **Out of scope:** positions (Phase 26), merge, bulk status update (schema §42 mentions it; defer until asked), invitations.
- **Backend tasks:** none. **Integration tasks:** proxy-based calls, error mapping.
- **Frontend tasks:** all items under Scope.
- **Testing tasks:** FT baseline; Playwright: create → edit → mark alumni → restore; Department Admin cannot open the section (UX) and gets 403 from the API.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** table populated/empty/filtered/loading skeleton, forms with validation errors, status dialog, mobile layout; user reviews responsive layouts. Status pills use the `design.md` §2.4 mapping.
- **Acceptance criteria:** ADM-01/03 for members; plain-language messages; keyboard operable.
- **Files/modules affected:** `frontend/src/{features/members(admin),app/dashboard/members}`.
- **Must not touch:** `backend/**`, public member pages.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 19.

---

### Phase 19 — Members — Public Directory, Profile & /me

- **Feature/page:** `/members`, `/members/[slug]`, `/me`.
- **Objective:** the public can browse members and view profiles; members edit their own permitted fields and privacy (MEM-01..06, MEM-14, MEM-19, MEM-20, PRIV-04, ALU-02, ALU-03).
- **Dependencies / why here:** Phase 17. Sections that need later data are added by their phases (RD-11).
- **Scope**
  - `/members`: member cards (1:1 photo, name, department/batch), search and filters reflected in the URL, pagination, empty state. Position display and position/team filters come in Phase 27.
  - `/members/[slug]`: header (photo, name, "IEEE CS Member" or "Alumni" badge with years active from joining date to alumni date), basic info, social links; **no** section is rendered until its data exists (MEM-14).
  - `/me`: edit preferred name, photo (upload with 1:1 preview), bio, links, privacy toggles; admin-controlled fields shown read-only with a pointer to contact the chapter (correction requests are NC-14).
  - Nav: Members in the header, footer Chapter link; profile menu gains **My Profile** (`/me`).
- **Out of scope:** positions, journey, participation, achievements, certificates, projects, publications, posts.
- **Backend tasks:** none.
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** directory and profile are fetched server-side with URL-driven filters; `/me` mutations go through the proxy and revalidate the public profile.
- **Testing tasks:** FT baseline; Playwright: edit profile → public view updates; **turn email private → the network payload of the public profile has no email** (matches the PRD Phase 3 gate wording); alumni profile stays reachable.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** directory populated/empty/searching/mobile; profile full/minimal/alumni; `/me` editor default/validation/saving/success; user reviews responsive layouts.
- **Acceptance criteria:** MEM-01..06/14/19/20, PRIV-04/05 in the UI; IA-01 URLs stable; profile metadata title/description present.
- **Files/modules affected:** `frontend/src/{features/members(public,me),app/(public)/members,app/me}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 20.

---

### Phase 20 — Events — Backend Core

- **Feature/page:** `events/` categories, events, speakers, event–partner links.
- **Objective:** events can be created, published, archived and read publicly; lifecycle status is derived from dates (EVT-01..10, IA-02, EVT-05, SPO-02).
- **Dependencies / why here:** Phase 17 (speakers may be members), Phase 11 (storage, partners), Phase 03 (scope enforcement, first used on a real resource: `EVENTS` domain).
- **Blocking decisions:** NC-05 (event permission codes: `event.delete` in schema vs `event.archive` in Architecture; category permission) · RD-17 (derive status in code/queries, no DB view).
- **Scope**
  - Tables `event_categories`, `events`, `event_speakers`, `event_partners` (registration and participation tables come with their phases). Migration `0007_events_core`. Registration-related columns of `events` exist per schema; they are exposed and validated in Phase 22.
  - Categories: admin-editable rows (seeded with the 11 from schema §53), active flag and order.
  - Events: CRUD with slug = title + year (unique, suffix on collision, **immutable** after issue), `end_at ≥ start_at` (DTO + DB CHECK), publish/unpublish, archive/restore, audit. Department Admin restricted to the `EVENTS` domain on every mutation.
  - **Derived status** as a pure function `deriveEventStatus(now, start, end)` plus SQL predicates for the filters (Upcoming/Ongoing/Completed) with an injectable clock; year and category filters; cursor pagination with stable ordering; filters accepted from URL query params.
  - Speakers (member link or external), banner upload, report rich text (reuse the Phase 10 sanitizer) with optional PDF, partner association.
  - `PublicEvent*` DTOs (published and not deleted only; drafts 404) vs `AdminEvent*`.
- **Out of scope:** registration, capacity, participation, gallery link, UI, participant lists.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the Swagger contract and filter query-parameter schema are documented for Phase 21.
- **Testing tasks:** BT; table-driven status tests at exact start/end boundaries; filter combinations; slug-year rule, collision suffix, immutability across title change; scope test (Events admin allowed, Gallery admin denied); drafts not public; CHECK constraints; sanitizer on report; banner/PDF validation.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** EVT-01..10 and EVT-05 at API level; status never stored.
- **Files/modules affected:** `backend/src/events/{events,event-categories,speakers}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, members code (consume `MembersService`).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 21.

---

### Phase 21 — Events — Frontend Core

- **Feature/page:** `dashboard/events`, `/events`, `/events/[slug]`, Home events section.
- **Objective:** admins manage events; the public finds any event quickly (PRD success metric: find a past event in under 60 seconds).
- **Dependencies / why here:** Phase 20.
- **Scope**
  - **Dashboard:** events table (search, filters status/category/year, sort, pagination), create/edit form (rich-text description and report, banner upload, dates, venue or online link, speakers editor, partner multi-select, PDF report), publish/unpublish/archive/restore, category manager. Nav item **Events** for users with any `event.*` permission.
  - **Public:** `/events` with All/Upcoming/Ongoing/Completed tabs plus Year and Category filters in the URL (server-rendered, shareable: EVT-06), event cards (16:9 banner, title, date, status badge per `design.md` §2.4, View Event), pagination; `/events/[slug]` with banner, title, description, date/time, venue or online link, speakers, partners, report/PDF. No registration block or gallery link yet.
  - **Home:** "Recent events" section (HOME-05) with light status tabs, the category **marquee** under the hero (static wrapped row under reduced motion), and `[Explore Events]` added to the closing CTA. Events nav item and footer Explore link seeded.
- **Out of scope:** registration block (Phase 23), participant list/count (Phase 24), gallery link (Phase 38).
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** URL query ↔ API filters; event pages are revalidated after admin publish or edit.
- **Testing tasks:** FT baseline; Playwright: create → publish → visible with correct derived status; filters reflected in the URL and shareable; drafts 404 publicly; Home Lighthouse ≥ 90 after adding the section.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** dashboard list/form/category manager; `/events` (each tab, filtered, empty, mobile); detail (upcoming/ongoing/completed/online); Home events section populated/empty and marquee static vs animated; user reviews responsive layouts.
- **Acceptance criteria:** EVT-01..10, HOME-05, HOME-14 (events); WCAG checks on new pages.
- **Files/modules affected:** `frontend/src/{features/events,app/(public)/events,app/dashboard/events,components/sections}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 22.

---

### Phase 22 — Event Registration — Backend

- **Feature/page:** registration APIs, capacity, CSV export.
- **Objective:** people can register safely; capacity can never be exceeded, even concurrently (EVT-11, EVT-13..17).
- **Dependencies / why here:** Phase 20, Phase 13 (`EmailService`).
- **Blocking decisions:** NC-14 (`event_registrations.status` values are undefined; propose minimal REGISTERED/CANCELLED; confirm) · capacity semantics (NULL = unlimited).
- **Scope**
  - Tables `event_registration_fields`, `event_registrations` (schema §10.3–10.4). Migration `0008_event_registrations`.
  - Per-event field configuration (defaults: name and email required; student ID, department, batch, phone toggleable) and registration settings (enabled, open/close dates, capacity) with validation.
  - **Derived registration status** Coming Soon / Open / Closed / Full from enabled + dates + capacity + registered count (pure function, tested).
  - `POST /api/v1/events/:slug/registrations` (public, throttled): dynamic server-side validation from the field config, submitted **snapshot** stored, duplicate email per event → 409, member id taken from the authenticated principal only, capacity enforced in a transaction with a row lock on the event (`EVENT_CAPACITY_REACHED`), confirmation email (EVT-16).
  - Admin: list/search/filter/sort/paginate registrations; **CSV export** (EVT-17) with formula-injection protection; scoped to `EVENTS`.
  - Registration does **not** create participation (EVT-18).
- **Out of scope:** UI, participation, cancellation flows not in the PRD, paid registration (NG-01).
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the contract for the dynamic registration form (field config + status) is documented for Phase 23; the confirmation email is verified in the sink.
- **Testing tasks:** BT; **concurrency test** (N parallel requests at capacity never exceed it); status derivation table-driven; field-config validation; snapshot immutability after profile change; CSV correctness and escaping; confirmation email in the sink; throttling.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** EVT-11/13/14/16/17/18 at API level.
- **Files/modules affected:** `backend/src/events/registrations`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, participation.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 23.

---

### Phase 23 — Event Registration — Frontend & Integration

- **Feature/page:** `/events/[slug]/register`, registration block, dashboard registrations.
- **Objective:** register end to end; admins configure and export (EVT-11, EVT-13..17).
- **Dependencies / why here:** Phase 22.
- **Scope:** dynamic registration form built from the field config (RHF + Zod generated at runtime), pre-filled from the member profile when signed in (EVT-15), states for Open / Closed / Full / Coming Soon with the `design.md` §2.4 badge colors, success screen, duplicate and capacity-reached errors; registration block on the event detail; dashboard event edit gains registration settings and field toggles; `dashboard/events/[id]/registrations` table with counts and a CSV export button.
- **Out of scope:** participation UI (Phase 24).
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** the form is built at runtime from the field-config endpoint; status refetches after submit; CSV download goes through the proxy.
- **Testing tasks:** FT baseline; Playwright: create and publish an event → register as a visitor → confirmation in the email sink → visible in the dashboard → export CSV → filling capacity flips the block to Full.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** register form default/validation/prefilled/success/duplicate/full/closed/coming soon; event detail blocks; dashboard settings and registrations; user reviews responsive layouts.
- **Acceptance criteria:** EVT-11/13/14/15/16/17 in the UI.
- **Files/modules affected:** `frontend/src/{features/events(registration),app/(public)/events/[slug]/register,app/dashboard/events/[id]}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 24.

---

### Phase 24 — Event Participation

- **Feature/page:** participation records (backend + dashboard + public count/list).
- **Objective:** admins confirm who actually took part and in what role; this is the source for journeys and certificates. **Closes the PRD Phase 2 gate** (EVT-12, EVT-18..23).
- **Dependencies / why here:** Phase 17 (member picker) and 22. Journey (Phase 25) and certificates (Phase 30) need these records.
- **Blocking decisions:** NC-14 (how to correct a wrongly confirmed participation: `schema.md` gives `event_participations` no `deleted_at`, and DATA-01 forbids hard deletes by normal admin action; default proposal is to add a nullable `deleted_at`, which needs approval) · uniqueness strategy for duplicates.
- **Scope**
  - **Backend tasks:** tables `event_participation_roles` (seed the 6 roles) and `event_participations`. Migration `0009_event_participations`. Endpoints (`event.participation.manage`, scoped to `EVENTS`): add one or many in a single transaction, member or external (name/email, no fake member), confirm directly from selected registrations, change role, remove/correct (per decision). `confirmed_by`/`confirmed_at` set server-side. Partial unique indexes prevent duplicates for member+event+role and for external email+event+role. Public: participant **count** always; **list** only when `show_participants` is true (respecting member privacy).
  - **Frontend tasks:** event → Participation tab: participants table with role filter, member picker (Command combobox using the Phase 17 search), add external person, bulk confirm from registrations, bulk role change, correction; `show_participants` toggle in the event form; participant count/list on the public detail.
- **Out of scope:** certificates, journey display, attendance scanning.
- **Integration tasks:** registration → participation confirmation path, public count/list on the event page, and the member picker backed by the Phase 17 search.
- **Testing tasks:** BT; duplicates rejected; bulk is atomic (one invalid row → nothing saved); registration is never auto-converted; scope; **PRD Phase 2 lifecycle E2E** using a controllable clock: create → publish → registrations open → close → confirm participants → event becomes Completed by date, CSV export correct.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** participation UI (empty/populated), member picker, bulk confirm dialog, external form, public count and list variants; user reviews responsive layouts.
- **Acceptance criteria:** EVT-12/18..23; PRD Phase 2 gate passes.
- **Files/modules affected:** `backend/src/events/participations`, `frontend/src/features/events(participation)`.
- **Must not touch:** registration logic, members internals (consume services).
- **Note:** this phase is the largest in the events group. If it proves too large during execution, raise it with the user before splitting (backend first, then frontend).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 25.

---

### Phase 25 — Organization — Backend

- **Feature/page:** `organization/` sessions, teams, position titles, positions; journey service v1.
- **Objective:** positions are historical records; committees, alumni groupings and the derived journey exist at API level (MEM-15..18, MEM-07, DATA-03, DATA-04, ALU-04, ALU-05).
- **Dependencies / why here:** Phase 17 (members), Phase 24 (participations feed the journey).
- **Blocking decisions:** NC-10 (seed values for position titles, teams and their display order; schema/PRD give examples only: e.g. Chairperson … Executive Member; Technical, Creative, Research, Media, Events).
- **Scope**
  - Tables `sessions`, `teams`, `position_titles`, `positions` (schema §9). Migration `0010_organization`. One-current-session rule via a partial unique index.
  - CRUD for sessions, teams, titles (display order/level, never hardcoded in code); positions: assign, end (with date), multiple and simultaneous positions; `end_date ≥ start_date` CHECK; `is_current` derived; only Executive Admin and above (MEM-17); ending never deletes (MEM-18).
  - Queries: current committee (`GET /team`), past committee by session (`GET /team/:session`), alumni grouped by session/position; add current position/team to the public directory DTO and filters (extends Phase 17 endpoints); positions history on the profile.
  - **Journey service v1** in `members/journey`: composes confirmed participations (via the events module's service) and positions (via `OrganizationService`) into one chronological list ending "Present" or "Alumni since YYYY". Sources are added by later phases (RD-18): achievements (source Phase 28, rendered Phase 29) and certificates (source Phase 30, rendered Phase 32).
- **Out of scope:** UI, achievements/certificates in the journey, history timeline entries.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** fixture-driven journey, committee and alumni endpoints are documented for Phases 26–27; the directory DTO is extended in place.
- **Testing tasks:** BT; **fixture: a member with three positions across two sessions and five participations yields the correct chronological journey with no manual entry** (PRD Phase 3 gate); simultaneous positions; ending keeps the record; title deletion blocked while referenced; ordering follows `display_order`; Member cannot self-assign a position.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** MEM-07/15..18, DATA-03/04 at API level.
- **Files/modules affected:** `backend/src/{organization/**,members/journey}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, events internals.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 26.

---

### Phase 26 — Organization — Dashboard UI

- **Feature/page:** `dashboard/committee` (Executive Committee).
- **Objective:** committee handover needs no data migration: create a session, end old positions, assign new ones (PRD §1.4, MEM-15..18).
- **Dependencies / why here:** Phase 25.
- **Scope:** sessions manager (create, mark current), teams and position titles (ordering controls), positions per session (assign via member picker, end with a date and confirmation), a per-member position history view; link to the alumni-transition action from Phase 18. Nav item **Executive Committee** (position permissions).
- **Out of scope:** public pages (Phase 27), bulk handover wizard.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** assign/end flows go through the proxy; committee changes revalidate the public team pages.
- **Testing tasks:** FT baseline; Playwright handover scenario: new session → end all old positions → assign new ones → old history intact.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** committee grid populated/empty, assign dialog, end-position confirm, ordering controls, mobile; user reviews responsive layouts.
- **Acceptance criteria:** MEM-15..18 in the UI; plain-language labels only.
- **Files/modules affected:** `frontend/src/{features/organization,app/dashboard/committee}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 27.

---

### Phase 27 — Organization — Public Pages & Member Journey

- **Feature/page:** `/team`, `/team/[session]`, `/alumni`, and profile positions/journey/participation. Home team preview.
- **Objective:** the public sees the current and past committees, alumni, and every member's journey built from real records. **Closes the PRD Phase 3 gate** (MEM-04, MEM-07, MEM-10, MEM-01, MEM-02, HOME-06, ALU-03..05).
- **Dependencies / why here:** Phase 25.
- **Scope:** `/team` (photo, name, position, session, linked to profile; empty state), `/team/[session]` (past committee; unknown session → 404), `/alumni` (browse by session and position; card with photo, positions, sessions); profile header gains current position + session; vertical **journey timeline** (`design.md` §9: border-colored line, dots by type; readable and keyboard-navigable without animation); participation list with role per event (MEM-10); positions history; directory cards show current position and gain position/team filters; Home **Team preview** (HOME-06) as one row. Footer Chapter: Team; alumni link seeded.
- **Out of scope:** achievements, certificates and other profile sections (added by their phases).
- **Backend tasks:** none.
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** server-side fetch of team, alumni and journey endpoints; profile sections are composed from the journey response and unknown node types are ignored.
- **Testing tasks:** FT baseline; **PRD Phase 3 gate:** the seeded member (three positions across two sessions, five participations) renders a correct chronological journey with no manual entry; private fields absent from the payload (inspect the response); alumni transition keeps `/members/[slug]` live; Home Lighthouse ≥ 90.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/team` populated/empty, `/team/2025-2026`, `/alumni`, profile with long journey (mobile and desktop), profile with no positions (sections hidden), Home team preview; user reviews responsive layouts.
- **Acceptance criteria:** as above; MEM-14 (empty sections hide); IA-03 (old URLs never 404).
- **Files/modules affected:** `frontend/src/{features/organization(public),features/members(profile sections),app/(public)/{team,alumni},components/sections}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 28.

---

### Phase 28 — Moderation & Achievements — Backend

- **Feature/page:** `submissions/` moderation core, `notifications/` in-app, and `content/achievements`.
- **Objective:** one shared review workflow exists, proven by its first content type; achievements exist as certificate and journey sources (SUB-01..07, ACH-01..04, MEM-08, PRIV-04).
- **Dependencies / why here:** Phases 17, 03, 13. Achievements come first among content types because certificates (Phase 30) and the journey depend on them; posts, projects and publications then reuse the workflow with only entity-specific work (RD-02).
- **Blocking decisions:** RD-09 (status model: submission status is the workflow state; content status is mirrored in the same transaction; "Approved/Published" is APPROVED with `published_at`; "Resubmit" is RETURNED → SUBMITTED) · NC-15 (does approval also publish, or are `*.review` and `*.publish` separate steps; default: approval publishes, publish permission checked at approval) · NC-14 (achievements "type" filter is undefined in the schema) · NC-05 (permission codes).
- **Scope**
  - Tables `submissions`, `submission_status_history`, `achievement_categories` (seed the 10 categories), `achievements` (**without** `project_id`, added in Phase 35), `notifications`. Migration `0011_moderation_achievements`.
  - **State machine** (Architecture §32): DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED | RETURNED | REJECTED; RETURNED → SUBMITTED; ARCHIVED. Illegal transition → 422. Feedback is **required** for RETURNED and REJECTED (SUB-02). Each transition runs in one transaction: submission, content status/`published_at`, history row, notification row, audit (Architecture §53).
  - `ContentAdapter` interface (existence/author check, status set, review summary). Only the ACHIEVEMENT adapter is written now; the polymorphic `content_id` is validated in the service, never pretended to be an FK (schema §15).
  - Review queue APIs are generic over content type (SUB-07): list/filter/search, start review, approve, return, reject, admin edit-before-publish with before/after audit (SUB-05). Department Admin limited to `ACHIEVEMENTS` scope.
  - Member APIs: own submissions with status and feedback (SUB-03); achievement draft create/edit/submit; only DRAFT/RETURNED items are author-editable.
  - Achievements: ACH-02 fields; **proof file in a new private bucket** with signed URLs for admins only during review (ACH-04), never in any public DTO; per-achievement visibility stored inside `members.privacy_settings` (RD-21); admin can enter an official achievement directly (published, audited).
  - `NotificationService` (in-app row + best-effort email through `EmailService`); `GET /me/notifications`, mark read (SUB-04).
  - Journey: **achievements source added** (date = `achievement_date`, honouring visibility).
- **Out of scope:** posts/projects/publications adapters, all UI, certificates.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** adapter registration and the review-queue contract are documented for Phase 29; notification rows are created inside the moderation transaction.
- **Testing tasks:** BT; full transition matrix; feedback required; author cannot edit APPROVED; other members cannot read or edit; concurrency (two admins approve once); transaction atomicity; proof unreachable publicly and absent from DTOs; visibility toggle honoured in public profile data; scope test.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** SUB-01..05/07 and ACH-01..04 at API level; the shared engine is not duplicated per type.
- **Files/modules affected:** `backend/src/{submissions,content/achievements,notifications/in-app,members/journey}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, applications, events.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 29.

---

### Phase 29 — Moderation & Achievements — Frontend & Integration

- **Feature/page:** `/me/submissions`, `dashboard/submissions`, `/achievements`, notification bell, profile Achievements, Home achievements strip.
- **Objective:** members submit and track achievements; admins review them in the single shared queue; approved items appear everywhere automatically (SUB-03, SUB-06, ACH-03, MEM-08, HOME-09).
- **Dependencies / why here:** Phase 28.
- **Scope**
  - **Member:** achievement form (RHF + Zod, proof upload), `/me/submissions` list with status badges (`design.md` §2.4 review mapping) and feedback, edit and resubmit; header bell (unread count, list, mark read); profile menu gains **My Submissions**.
  - **Dashboard:** `dashboard/submissions` review queue (content-type and status filters, search, pagination; detail pane with a type-specific renderer and signed-URL proof viewer; actions start review / approve / return / reject with feedback textarea; edit-before-publish); Overview widget "Pending submissions" (ADM-02). Nav item **Submissions**.
  - **Public:** `/achievements` (filters year, category, member; cards per `design.md` §13.6), profile Achievements section and journey nodes, Home achievements strip (HOME-09, e.g. "1st Place — National Hackathon 2026 · Name · Team"), nav seeds (More → Achievements; footer Explore).
- **Out of scope:** other content types' forms and renderers.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** signed-URL proof viewer, notification refetch, and propagation of approved items to Home, profile and journey.
- **Testing tasks:** FT baseline; Playwright: member submits → admin returns with feedback → member edits and resubmits → admin approves → item appears on `/achievements`, the profile, the journey and Home with no manual step; notification appears; proof file not reachable by a visitor; Home Lighthouse ≥ 90.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** submission form states, `/me/submissions` (each status), review queue and detail, feedback dialogs, bell, `/achievements` (filters/empty), profile section, Home strip populated/empty; user reviews responsive layouts.
- **Acceptance criteria:** as above; badges use the mapped tokens; SUB-06 author card shown on approved content.
- **Files/modules affected:** `frontend/src/{features/{submissions,achievements},app/me/submissions,app/dashboard/submissions,app/(public)/achievements,components/sections}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 30.

---

### Phase 30 — Certificates — Backend

- **Feature/page:** `certificates/` issuance, bulk issuance, revocation, verification, member access.
- **Objective:** certificates are permanent, verifiable and revocable, with non-guessable codes and rate-limited public verification (CER-01..10).
- **Dependencies / why here:** Phase 24 (participations) and Phase 28 (achievements) are its two sources. **Moved after Achievements** because `certificates.achievement_id` needs that table (RD-02).
- **Blocking decisions:** **NC-09 / Q-07** (uploaded designed PDFs vs system-generated certificates; must be answered before any code) · library approvals accordingly (QR code library; PDF library only if generated) · NC-14 (participation roles MENTOR/JUDGE have no matching certificate type; certificates for external attendees are impossible because `certificates.member_id` is required) · RD for render-on-demand vs stored file.
- **Scope**
  - Table `certificates` (schema §16) with FKs to participation/achievement/event and `RESTRICT` deletes; CHECK that exactly one source is set; type ↔ source consistency validated. Migration `0012_certificates`.
  - Verification code: cryptographically random, ≥ 128 bits, non-sequential, unique, format-validated (CER-03).
  - Issue single (`certificate.issue`, Executive/Super Admin only) and **bulk** (CER-09: event + roles/participations, one transaction, already-issued rows skipped and reported); revoke with required reason, audit, `CERTIFICATE_ALREADY_REVOKED` on repeat.
  - **Public verify** `GET /api/v1/certificates/:code` → `VALID | REVOKED | INVALID` with only the allowed fields (recipient name, title, type, event, issue date, issuing chapter, revocation date); uniform responses; a dedicated `verify` throttle profile (CER-04, CER-07, CER-10).
  - Member: own list and download (CER-08). QR/URL generation pointing at the public verify URL (CER-06). If generated: on-demand render per the decision; design per `design.md` §11 (restrained palette, thin `primary-500` seal, chapter logo, no semantic colors).
  - Notification "certificate issued" via `NotificationService`. Journey: **certificates source added**; revoked certificates are hidden from public profile/journey (default, NC-14).
- **Out of scope:** UI, external-attendee certificates, email delivery of PDFs, async generation/queues.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the public verify contract, QR target URL configuration and download endpoints are documented for Phases 31–32.
- **Testing tasks:** BT; code entropy/format and non-sequence checks; valid → VALID; revoked → REVOKED (never 404); unknown/malformed → INVALID with the same shape; throttle returns 429; bulk atomicity and idempotent re-run; source consistency; public DTO leaks no internals; owner-only download.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A (generated certificate visuals are checked in Phase 32 if applicable).
- **Acceptance criteria:** CER-01..04/06/07/08/09/10 at API level.
- **Files/modules affected:** `backend/src/certificates/**`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, participation/achievement internals (consume services).
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 31.

---

### Phase 31 — Certificates — Dashboard UI

- **Feature/page:** `dashboard/certificates`.
- **Objective:** Executive Admins issue, bulk-issue and revoke certificates without technical knowledge (CER-01, CER-07, CER-09).
- **Dependencies / why here:** Phase 30.
- **Scope:** certificates table (search, filter type/status/event, pagination); single issue via participation/achievement pickers; **bulk issue wizard** (choose event → choose roles or participants with select-all → summary → result showing issued vs skipped); revoke dialog with reason; detail view with verification link/QR preview and download. Nav item **Certificates** (`certificate.issue`).
- **Out of scope:** public verify pages, `/me/certificates`.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** the bulk wizard talks to the bulk endpoint (issued vs skipped results); a revoke shows immediately in the list and on the verify page.
- **Testing tasks:** FT baseline; Playwright: bulk-issue **20 participants in one action**; revoke one; Department Admin cannot see the section and the API returns 403.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** table, single issue, each wizard step, result summary, revoke dialog, mobile; user reviews responsive layouts.
- **Acceptance criteria:** CER-01/07/09 in the UI; long lists remain usable on mobile.
- **Files/modules affected:** `frontend/src/{features/certificates(admin),app/dashboard/certificates}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 32.

---

### Phase 32 — Certificates — Public Verification & Member Certificates

- **Feature/page:** `/verify`, `/verify/[code]`, `/me/certificates`, profile Certificates section.
- **Objective:** anyone can verify a certificate; members can download their own. **Closes the PRD Phase 4 gate** (CER-04..06, CER-08, CER-10, MEM-09, PRIV-03).
- **Dependencies / why here:** Phase 30.
- **Scope:** `/verify` code-entry form (input normalisation, accessible errors); `/verify/[code]` with **VALID / REVOKED (with revocation date) / INVALID** states using the restrained palette of `design.md` §11 (status carried by text and icon, not by semantic color) and `noindex`; rate-limit message; `/me/certificates` (list, download, verification link, QR); profile Certificates section (public metadata only: title, type, event, issue date, verification code) and journey nodes; profile menu gains **My Certificates**; verify nav/footer item seeded per the PRD. If certificates are generated, visually verify the certificate render against `design.md` §11.
- **Out of scope:** issuance UI (Phase 31), any auth on verify.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** verify pages call the public endpoint server-side; the QR/URL produced in Phase 30 lands on `/verify/[code]`.
- **Testing tasks:** FT baseline; **decode the QR from a generated certificate and assert it lands on a valid verification page**; revoke → the same URL shows Revoked, not 404; repeated invalid attempts → 429 message; enumeration responses uniform; Playwright; axe.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** `/verify` default/error/rate-limited; `/verify/[code]` valid/revoked/invalid on mobile and desktop; `/me/certificates` populated/empty; profile section; certificate render (if generated); user reviews responsive layouts. The printed/QR path is also checked by the user with a real phone scan, recorded in the report.
- **Acceptance criteria (PRD Phase 4 gate):** 20 bulk-issued certificates verify; a QR scan lands on a valid page; a revoked certificate reports Revoked; verification is rate-limited.
- **Files/modules affected:** `frontend/src/{features/certificates(public),app/(public)/verify,app/me/certificates}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 33.

---

### Phase 33 — Posts — Backend

- **Feature/page:** `content/posts`, tags.
- **Objective:** members can author posts that go through the shared moderation flow and are read publicly (POST-01..05, SUB-05).
- **Dependencies / why here:** Phase 28 (moderation engine), Phase 10 (sanitizer), Phase 11 (storage).
- **Blocking decisions:** NC-14 (may authors edit an approved post, or must an edit return it to review; default: only admins edit approved content) · NC-05 (permissions).
- **Scope:** tables `post_types` (seed 7), `posts`, `tags`, `post_tags` (normalised, never comma strings). Migration `0013_posts`. POST adapter registered with the engine. Member CRUD for own drafts; cover upload; body sanitised on write **and** read; reading time and excerpt computed server-side; unique slugs. Admin edit-before-publish. Public: list (published only) filtered by type/tag/author with cursor pagination; detail with author-card DTO (name, photo, slug) and related posts (shared tags/type); `GET /members/:slug/posts` (MEM-13). Department Admin scope `POSTS`. No comments (POST-05).
- **Out of scope:** UI, comments/reactions (Q-06), scheduled publishing.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the Swagger contract for feed, detail, author card and related posts is documented for Phase 34.
- **Testing tasks:** BT; XSS payloads including inside code blocks and image URLs; unpublished never public; tag normalisation; related-posts rule; state machine through the shared engine; scope.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** POST-01/03/04 and SUB-05 at API level.
- **Files/modules affected:** `backend/src/content/posts`, `backend/src/submissions` (register adapter only), `backend/prisma/**`.
- **Must not touch:** `frontend/**`, other content adapters.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 34.

---

### Phase 34 — Posts — Frontend & Integration

- **Feature/page:** post editor, `/posts`, `/posts/[slug]`, profile Posts, Home recent posts.
- **Objective:** members write and submit posts; the public reads approved ones (POST-01..04, MEM-13, HOME-07).
- **Dependencies / why here:** Phase 33; editor infrastructure from Phase 10.
- **Blocking decisions:** NC-14 (`/posts` is in the URL map but not in the PRD nav list; default: reachable from the Home section, profiles and a footer/More entry only if the user asks).
- **Scope:** rich-text editor page under `/me/submissions` with images and code blocks (POST-02), cover, tags, type, save draft, submit, edit returned; review-queue renderer for posts with edit-before-publish; `/posts` feed (cards, filters, pagination); `/posts/[slug]` (cover, reading time, tags, author card, related posts); profile Posts section; Home "Recent posts" section (approved only) with empty state.
- **Out of scope:** structured data (Phase 42), comments.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** editor image upload path, submission through the shared engine, and propagation of approved posts to feed, profile and Home.
- **Testing tasks:** FT baseline; Playwright: write → submit → approve → visible on feed, profile and Home; hostile content renders inert; editor is keyboard operable; editor code split so it loads only on editor pages.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** editor default/dirty/error/saved, feed populated/empty/filtered, article with code block and image, Home posts populated/empty; user reviews responsive layouts.
- **Acceptance criteria:** POST-01..04; Home Lighthouse ≥ 90 preserved.
- **Files/modules affected:** `frontend/src/{features/posts,app/(public)/posts,app/me/submissions,components/sections}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 35.

---

### Phase 35 — Projects / Innovations

- **Feature/page:** `content/projects` backend + `/innovations`, submission form, review renderer, profile Projects, Home innovations.
- **Objective:** members showcase projects through the shared workflow (INN-01..03, MEM-11, HOME-08).
- **Dependencies / why here:** Phase 28 engine. Adds the deferred `achievements.project_id`.
- **Blocking decisions:** **NC-20** (`schema.md` `projects` has **no tech-stack field** but INN-01 requires one; default proposal: reuse `tags` through a new `project_tags` junction, needs approval under the Architecture Change Protocol) · NC-14 (no project detail route exists in the URL map; default: cards link to repo/demo/author profile).
- **Scope**
  - **Backend tasks:** tables `project_categories` (seed 6), `projects`, `project_members` (member or external name), the tech-stack solution, additive migration adding nullable `achievements.project_id` (`SET NULL`). PROJECT adapter. Member CRUD for own drafts; cover upload; slug; public list with filters category/year/member (INN-03). Scope `PROJECTS`.
  - **Frontend tasks:** submission form (team members picker with member or external name, repo and demo links, category, cover, tags), review renderer, `/innovations` (feature cards per `design.md` §9 with tech-stack chips), profile Projects section, Home innovations showcase ("Explore Member Showcase →"), nav seeds. The achievements form gains the related-project selector.
- **Out of scope:** project detail page, project comments.
- **Integration tasks:** project ↔ achievement link; approved projects propagate to Home and the author's profile.
- **Testing tasks:** BT; FT baseline; external collaborators are plain names; `SET NULL` behaviour; Playwright submit → approve → visible on `/innovations`, profile and Home; Home Lighthouse ≥ 90.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** form, `/innovations` filters/empty, review detail, profile section, Home showcase populated/empty; user reviews responsive layouts.
- **Acceptance criteria:** INN-01..03, MEM-11, HOME-08.
- **Files/modules affected:** `backend/src/content/projects`, `backend/src/content/achievements` (one column), `frontend/src/features/projects`, `frontend/src/app/(public)/innovations`.
- **Must not touch:** posts, publications, certificates.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 36.

---

### Phase 36 — Publications

- **Feature/page:** `content/publications` backend + `/publications`, submission form, review renderer, profile Publications.
- **Objective:** a citable publication archive through the shared workflow. **Closes the PRD Phase 5 gate** (PUB-01..05, MEM-12, SUB-07).
- **Dependencies / why here:** Phase 28 engine.
- **Scope**
  - **Backend tasks:** tables `publication_types` (seed 5), `publications`, `publication_authors` (ordered; member or external name). PUBLICATION adapter. DOI normalisation; **PDF gated behind an admin confirmation** (`pdf_redistribution_confirmed`, settable only by admins; unconfirmed PDFs are never exposed) (PUB-04); **IEEE-format citation generator** as a pure, unit-tested function (PUB-05). Scope `PUBLICATIONS`. Public list filters year/type/author.
  - **Frontend tasks:** submission form, review renderer (including the redistribution confirmation control for admins), `/publications` with copy-citation button, profile Publications section, nav seeds (More → Publications; footer Explore).
- **Out of scope:** Home publications section (publications appear via statistics and profiles), citation styles other than IEEE.
- **Integration tasks:** the admin PDF-confirmation control gates the public PDF URL; the UI copies the citation string returned by the API.
- **Testing tasks:** BT; FT baseline; citation fixtures (journal, conference, thesis, many authors); PDF invisible until confirmed and unsettable by non-admins; author order; Playwright flow.
- **PRD Phase 5 gate checks (whole group):** one reviewer queue handles all four content types; a returned submission carries feedback to the author who edits and resubmits; approved content appears on Home and the author's profile automatically.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** form, `/publications` (filters, citation copied state, empty), review detail with the PDF control, profile section; user reviews responsive layouts.
- **Acceptance criteria:** PUB-01..05, MEM-12; PRD Phase 5 gate passes.
- **Files/modules affected:** `backend/src/content/publications`, `frontend/src/features/publications`, `frontend/src/app/(public)/publications`.
- **Must not touch:** other content adapters.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 37.

---

### Phase 37 — Gallery — Backend

- **Feature/page:** `archive/gallery` albums and items.
- **Objective:** albums (event-linked or standalone) hold images and video embeds; uploads are safe and scale to bulk (GAL-01, GAL-02, GAL-04, GAL-06).
- **Dependencies / why here:** Phase 20 (events), Phase 11 (storage).
- **Blocking decisions:** NC-17 / Q-08 (confirm Supabase Storage for images and embed links for video) · upload path: the platform's request-body limit on the frontend host makes large multipart uploads through the Next proxy unreliable, so bulk images use **backend-issued signed upload URLs** and a finalise step (recommended, confirm) · image variants: rely on `next/image` first; add stored variants only if measurement in Phase 44 shows a need (TechStack rule 30).
- **Scope:** tables `gallery_albums`, `gallery_items` (schema §17). Migration `0014_gallery`. Album CRUD (slug, year, optional event link, cover), scoped to `GALLERY`; item flow: request signed upload → client uploads → finalise verifies object, sniffs MIME, strips EXIF, records the item; video embeds validated against an allow-list of providers; caption, alt text, order, soft delete; public: albums by year, album detail with cursor pagination, event album lookup (`/events/:slug/gallery`), event DTO exposes its album slug (GAL-06).
- **Out of scope:** UI, self-hosted video, face tagging, image editing.
- **Backend tasks:** all items under Scope.
- **Frontend tasks:** none.
- **Integration tasks:** the signed-upload → finalise contract is documented for Phase 38; the event DTO exposes its album slug.
- **Testing tasks:** BT; finalise rejects missing object, non-image and oversize; EXIF removed; embed allow-list; ordering; scope (Media Admin allowed, Events Admin denied); soft delete/restore.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** N/A.
- **Acceptance criteria:** GAL-01/02/06 at API level; uploads never touch the database as binaries.
- **Files/modules affected:** `backend/src/{archive/gallery,storage}`, `backend/prisma/**`.
- **Must not touch:** `frontend/**`, events internals except the album-slug field in the public DTO.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 38.

---

### Phase 38 — Gallery — Frontend & Integration

- **Feature/page:** `dashboard/gallery`, `/gallery`, `/gallery/[album]`, `/events/[slug]/gallery`.
- **Objective:** media admins bulk-upload with drag and drop; the public browses by year and album with an accessible lightbox (GAL-01..06).
- **Dependencies / why here:** Phase 37.
- **Blocking decisions:** NC-14 (`/gallery/[album]` is implied by "Year → Album" but not listed in the URL map; default: use it).
- **Scope:** dashboard album list and editor; **drag-and-drop bulk upload** with per-file progress, retry and cancel, plus a plain file-input fallback (no new dependency); alt text/caption editing, order controls, set cover, add video embed; public `/gallery` (Year → Album), album page with masonry (uncropped, `design.md` §7), **lightbox** with keyboard navigation (arrows, Escape, focus trap, alt text) and touch support, lazy loading with `next/image`; event detail gets "View gallery" and the album links back to the event; nav seeds (Gallery in the main nav, footer Explore).
- **Out of scope:** SEO extras (Phase 42).
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** browser → signed upload URL → Supabase Storage → finalise; retry/cancel semantics; event ↔ album links.
- **Testing tasks:** FT baseline; Playwright: upload 10 images (progress, one failing file retried) → appear in order; lightbox keyboard/focus; mobile swipe; Lighthouse on `/gallery`.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** dashboard upload states (queued/uploading/failed/done), year view, album masonry, lightbox open (desktop and mobile), empty states; user reviews responsive layouts.
- **Acceptance criteria:** GAL-01..06; lightbox fully keyboard operable; images lazy-loaded.
- **Files/modules affected:** `frontend/src/{features/gallery,app/(public)/{gallery,events/[slug]/gallery},app/dashboard/gallery}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 39.

---

### Phase 39 — History Timeline

- **Feature/page:** `archive/history` + `/history` + `dashboard/history`.
- **Objective:** a visual chapter timeline by year that links to archived records instead of duplicating them (HIS-01..05).
- **Dependencies / why here:** needs events, sessions, projects, achievements and publications to reference.
- **Blocking decisions:** NC-14 (which events count as "major" is undefined; default: only records an admin links through a history entry are shown, while sessions appear automatically in their start year with a link to `/team/[session]`).
- **Scope**
  - **Backend tasks:** table `history_entries` with real nullable FKs to event/project/achievement/publication/session (schema §20; no polymorphic pair). Migration `0015_history`. CRUD scoped to `HISTORY`, milestone image upload, soft delete/restore, audit. Public timeline endpoint grouped by year.
  - **Frontend tasks:** dashboard entry manager (linked-record picker, date, description, image); `/history` vertical timeline server-rendered (readable without JavaScript animation, keyboard-navigable: HIS-05), each node linking to its record; nav seeds (More → History; footer Chapter).
- **Out of scope:** import tools for legacy data (raised in Phase 46 if needed).
- **Integration tasks:** linked-record pickers reuse existing admin list endpoints; timeline links resolve to live record pages.
- **Testing tasks:** BT; FK behaviour when a linked record is archived; year grouping including empty years; Playwright with JavaScript disabled still shows the timeline; keyboard traversal.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** timeline populated across several years, sparse years, empty state, mobile, JS-disabled render; user reviews responsive layouts.
- **Acceptance criteria:** HIS-01..05.
- **Files/modules affected:** `backend/src/archive/history`, `frontend/src/{features/history,app/(public)/history,app/dashboard/history}`.
- **Must not touch:** the modules being linked.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 40.

---

### Phase 40 — Statistics & Impact Numbers

- **Feature/page:** `statistics/` service, Home impact stats, About stats, stats configuration.
- **Objective:** chapter impact numbers are computed from the database, cached, and never cost many queries per visit (HOME-04, HOME-13, ABT-04, ADM-07).
- **Dependencies / why here:** the counted tables (members, events, projects, publications, achievements) all exist now, so no stat is faked.
- **Blocking decisions:** NC-12 (definitions: which statuses count as a "member"; which events count as "events" and "workshops"; published-only rules) · caching approach: in-process TTL cache with explicit invalidation, no Redis (RD-08).
- **Scope**
  - **Backend tasks:** `statistics/` module; one service computing the configured counts in a single batched query set; `GET /api/v1/statistics/public`; TTL cache plus explicit `invalidate()` calls from the few services that change counted data; `homepage.statistics` setting (which stats, labels, order) editable by Super Admin (ADM-07).
  - **Frontend tasks:** Home stats row after the hero/marquee (`design.md` §13.2) with **count-up** on scroll into view over `duration-slow`; under `prefers-reduced-motion` the final number shows immediately; About page stats (ABT-04) from the same source; dashboard `settings/statistics` configuration.
- **Out of scope:** analytics dashboards, historical charts, materialised views (unless measurement shows a need).
- **Integration tasks:** cache invalidation hooks from the counted modules; Server Component fetch with revalidation.
- **Testing tasks:** BT; correct counts on fixtures; **repeated requests within the TTL cause zero DB queries** (HOME-13); invalidation after a counted write; empty database renders zeros gracefully; count-up and reduced-motion tests; Home Lighthouse ≥ 90.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** stats row populated and zero, mobile, reduced-motion final state, About stats; configuration UI; user reviews responsive layouts.
- **Acceptance criteria:** HOME-04, HOME-13, ABT-04; numbers are never hardcoded.
- **Files/modules affected:** `backend/src/statistics`, `frontend/src/{features/statistics,components/sections,app/(public)/about,app/dashboard/settings/statistics}`.
- **Must not touch:** the counted modules' logic beyond calling `invalidate()`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 41.

---

### Phase 41 — Home & Dashboard Overview Completion

- **Feature/page:** `/` final verification and dashboard Overview.
- **Objective:** confirm Home implements every section in the intended order and the dashboard Overview shows every required widget (HOME-01..14, ADM-02, ADM-07 section toggles).
- **Dependencies / why here:** every Home data source now exists.
- **Blocking decisions:** NC-14 (where the "recent posts" section (HOME-07) sits; `design.md` §13 does not list it; default: after innovations).
- **Scope:** audit Home against `design.md` §13 (hero, marquee, stats, pillars, events, innovations, achievements, posts, team, sponsors, CTA, footer) and fix ordering/spacing gaps; implement the `homepage.sections` **section toggles** (ADM-07) with a Super Admin settings UI; complete the Overview widgets (pending submissions, pending applications, upcoming events, recent activity); run the **zero-content and full-content dry runs** for Home.
- **Out of scope:** new sections, redesigns, Three.js.
- **Backend tasks:** the `homepage.sections` registry key and its validation only.
- **Frontend tasks:** every other item under Scope.
- **Integration tasks:** toggles saved in settings drive the Home render; Overview widgets call existing endpoints.
- **Testing tasks:** Playwright Home with an empty database and with a fully seeded one; every section toggle on/off; Overview widget counts match data and respect permissions (a Department Admin sees only relevant widgets); Lighthouse performance and accessibility ≥ 90 on production build.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** Home full page empty/populated at the relevant responsive sizes, each section toggled off, Overview per role; compare against `design.md` §13 line by line.
- **Acceptance criteria:** the PRD Phase 1 gate statement "every homepage section renders correctly with real content and with zero content" passes for all 10 sections; Lighthouse ≥ 90.
- **Files/modules affected:** `frontend/src/{app/(public)/page.tsx,components/sections,app/dashboard/page.tsx,features/settings}`, `backend/src/settings` (one registry key).
- **Must not touch:** other features.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 42.

---

### Phase 42 — SEO

- **Feature/page:** metadata, sitemap, robots, structured data, OG images (frontend).
- **Objective:** every public page is discoverable and shareable; private areas are not indexed (NFR-04, NFR-11).
- **Dependencies / why here:** all public pages exist.
- **Scope:** audit and complete per-page `<title>`/description/canonical/Open Graph/Twitter metadata via a title template; dynamic OG images with `next/og` (no dependency) for Home, events, posts and members; `sitemap.ts` built from the public list endpoints (published/public records only, paginated); `robots.ts` (disallow `/dashboard`, `/me`, `/api`, `/login`; verification result pages `noindex`); JSON-LD builders for Organization, Event, Article and Person (Architecture §59); custom 404 with proper status.
- **Out of scope:** third-party analytics, redirects for renamed slugs (slugs are immutable, IA-01/IA-02).
- **Backend tasks:** none expected.
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** sitemap and JSON-LD are built from existing public endpoints; robots/noindex are verified against a production build.
- **Testing tasks:** unit tests for JSON-LD builders and sitemap generation (drafts and INACTIVE members excluded); metadata present on every public route (scripted crawl); `noindex` on dashboard, `/me`, verify results; Lighthouse SEO ≥ 90 on key pages.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** rendered OG images (1200×630) for one of each type; social-preview check.
- **Acceptance criteria:** NFR-04, NFR-11; structured data validates against schema.org expectations; nothing private indexed.
- **Files/modules affected:** `frontend/src/{app/sitemap.ts,app/robots.ts,lib/seo,per-route metadata}`.
- **Must not touch:** feature logic.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 43.

---

### Phase 43 — Dark Mode

- **Feature/page:** theme toggle and dark QA of every page.
- **Objective:** a correct dark theme on the whole site (NFR-09, `design.md` §2–5, §10).
- **Dependencies / why here:** tokens with dark values exist since Phase 01; all pages exist.
- **Scope:** toggle in the header and dashboard; default from `prefers-color-scheme`; preference in a cookie so the server renders the right theme with **no flash**; fix per-page dark defects (stepped surfaces instead of shadows, semantic color variants, logo visibility, focus ring); certificate render and verification pages keep their locked palette (`design.md` §11).
- **Out of scope:** new tokens, redesign.
- **Backend tasks:** none (any contract gap found is reported, not patched in this phase).
- **Frontend tasks:** all items under Scope.
- **Integration tasks:** the theme cookie is read on the server for first paint; the toggle persists across navigation.
- **Testing tasks:** toggle persistence; first paint has no theme flash; contrast tests for all dark pairs; axe on the theme toggle and materially changed shared components/routes; Lighthouse accessibility in dark on Home. The comprehensive all-route axe audit in both themes is reserved for Phase 44.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** **every shipped page** in dark at desktop and mobile (route list recorded in the report), plus key states (forms with errors, dialogs, tables, lightbox).
- **Acceptance criteria:** NFR-09; all dark pairs meet `design.md` §10 targets; no unreadable text or invisible borders.
- **Files/modules affected:** `frontend/src/{styles,components/navigation,per-page fixes}`.
- **Must not touch:** `backend/**`.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 44.

---

### Phase 44 — Accessibility & Performance Sweep

- **Feature/page:** whole-site audit and fixes.
- **Objective:** meet WCAG 2.1 AA and the performance target across the site (NFR-01..03, NFR-10).
- **Dependencies / why here:** everything is built; measuring earlier would be premature (TechStack rule 30).
- **Scope:** axe over every public and dashboard route (light and dark), zero serious/critical findings; keyboard walkthrough of the key flows (login, register for an event, join, lightbox, dashboard forms); focus management in dialogs and drawers; `aria-live` on form errors; heading hierarchy; reduced-motion check on every animated element. Performance: mobile-emulated Lighthouse on Home, `/events`, `/members`, `/gallery`, `/posts`, LCP < 2.5 s; bundle analysis (editor, lightbox, motion libraries not in initial bundles); image sizing/caching; API review with `EXPLAIN` on list endpoints using a realistic dataset (about 1,000 members, hundreds of events) and indexes added **only where measurement justifies** (schema §29).
- **Out of scope:** new features.
- **Backend tasks:** index or query fixes only where `EXPLAIN` evidence justifies them.
- **Frontend tasks:** accessibility and bundle/image fixes found by the audit.
- **Integration tasks:** critical end-to-end flows are re-run after the fixes.
- **Testing tasks:** scripted axe run; Lighthouse CI-style runs saved to `docs/verification/phase-44/`; query-plan evidence; manual screen-reader smoke test checklist (run by the user, recorded).
- **Human visual review (user-run; no Claude screenshot capture/assessment):** the user reviews the affected pages and Lighthouse results; optional before/after screenshots or report captures are user-owned evidence, not Claude tasks or automated gates.
- **Acceptance criteria:** zero serious/critical axe issues; LCP < 2.5 s on the listed pages in mobile emulation; no list endpoint does an unindexed scan at the test scale.
- **Files/modules affected:** any file where a defect is found; each fix is logged.
- **Must not touch:** feature scope.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 45.

---

### Phase 45 — Observability & Deployment

- **Feature/page:** monitoring, environments, deployment pipelines.
- **Objective:** a reproducible staging deployment with monitoring; production only on explicit user go-ahead (TechStack §33, §43–45; Architecture §63, §83, §88).
- **Dependencies / why here:** the product is feature complete; deployment choices should not bias earlier design.
- **Blocking decisions:** **NC-16** (NestJS host: Railway, Render or Fly.io; domain and registrar; chapter-controlled accounts for Vercel, Neon, Supabase, Resend and Sentry: Architecture §87) · Neon branch strategy for dev/staging/prod · production cutover timing (outward-facing, needs explicit approval).
- **Scope:** Sentry for backend and frontend with personal-data scrubbing and release tags; verification of structured log fields (request id, user id where appropriate, route, method, status, latency, error code, deployment version); production configuration (Swagger off, strict CORS, `Secure` cookies, env validation); staging and production environments fully isolated (development can never reach production); deploy pipelines with `prisma migrate deploy` using the direct DB URL; custom SMTP for Supabase Auth through Resend plus SPF/DKIM so invites and resets are deliverable; security-header review on Next; CI required checks documented.
- **Out of scope:** Redis, queues, autoscaling, Kubernetes.
- **Backend tasks:** Sentry, production config validation, log-field verification, migration-deploy step.
- **Frontend tasks:** Sentry and production headers/config.
- **Integration tasks:** staging wiring (Vercel ↔ backend host ↔ Neon ↔ Supabase ↔ Resend) and a smoke script.
- **Testing tasks:** staging smoke script (health, sign-in, public pages, verify page, an invite email arrives); rollback rehearsal; Sentry test event arrives redacted; logs carry the request id.
- **Human visual review (user-run; no Claude screenshot capture/assessment):** staging Home, login and dashboard at the relevant responsive sizes; Lighthouse against staging.
- **Acceptance criteria:** Architecture §94 Operations items (except backup/handover, Phase 46); no secret in the repo; environments isolated; before production, every `docs/assets-manifest.md` row marked `stand-in` is either replaced by a chapter photo or explicitly kept by the user (NC-21).
- **Files/modules affected:** `.github/workflows/`, infra config files, `backend/src/common/{logging,config}`, `frontend` Sentry setup, `docs/`.
- **Must not touch:** feature code.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next (not executed):** Phase 46.

---

### Phase 46 — Backups, Ownership & Handover

- **Feature/page:** operations documentation and the final content dry run. **Closes the PRD Phase 6 gate.**
- **Objective:** the archive survives committee turnover: backups are tested, ownership is documented, and non-technical people can run the site (NFR-08, PRD Phase 6 gate, Architecture §86–87).
- **Dependencies / why here:** final; requires deployed environments.
- **Blocking decisions:** NC-16 (real owners for every account, with at least two owners each) · Q-09 (does legacy history exist in usable form; if a bulk import is needed it is proposed and approved separately, never assumed) · backup mechanism (managed point-in-time restore where the plan supports it, plus a scheduled logical dump to chapter-controlled storage; confirm retention).
- **Scope:** automated daily database backup with retention; Storage object backup/export procedure (database backups do not cover files); **restore drill** into a scratch database with row counts and sample queries verified; ownership register (domain, GitHub, Vercel, NestJS host, Neon, Supabase, Resend, Sentry, secrets, backups, renewal dates); secret-rotation procedure; **admin guide** for every routine task (edit About, edit a footer link, create/publish an event, manage registrations and participation, issue/revoke certificates, review submissions, approve applications, committee handover, alumni transition, restore a deleted item) with screenshots; developer runbook; requirement-coverage table mapping every PRD ID to its phase and evidence.
- **Out of scope:** new features.
- **Backend tasks:** scheduled backup job configuration and restore scripts only.
- **Frontend tasks:** none.
- **Integration tasks:** backup → restore drill into a scratch database; guide steps validated on the deployed environment.
- **Testing tasks:** the restore drill; the content dry run with real data from **at least two past sessions** entered through the dashboard; a committee member who has never seen the codebase performs the routine tasks using only the guide (run by the user; the checklist is prepared here).
- **Human visual review (user-run; no Claude screenshot capture/assessment):** guide screenshots; dry-run pages at the relevant responsive sizes.
- **Acceptance criteria (PRD Phase 6 gate):** full dry run done; handover documentation exists and is usable by a first-time committee member; backup restore proven; PRD-wide coverage table complete.
- **Files/modules affected:** `docs/**`, CI schedule for backups.
- **Must not touch:** feature code.
- **Completion gate:** NOT complete until all acceptance criteria and verification steps pass (PG).
- **Next:** none. The project is feature complete. Backlog items (§12) need explicit approval.

---

## 8. Development and Verification Process

A phase is complete only when its implementation scope, acceptance criteria, applicable automated gates, and requirement evidence pass. Visual review is a separate user-owned human-in-the-loop step.

### 8.1 Bounded phase workflow

1. Read `AGENTS.md`, `DevelopmentStatus.md`, the requested phase block, and the matching row in `PhaseContextMap.md`. Resolve cited PRD IDs and read only mapped/necessary source sections and directly affected code.
2. Resolve blocking decisions before implementation; record approved decisions as ADRs.
3. Implement the phase scope only. Do not begin later phases or unrelated cleanup.
4. Run targeted checks as the implementation develops; do not wait until the end to discover local failures.
5. Classify findings using `AGENTS.md` §4.1: resolve blocking defects, report relevant non-blocking defects, and leave unrelated improvements untouched.
6. Run the applicable Phase Gate in §7.0 and collect concrete requirement evidence.
7. For UI changes, provide the user with the route and a concise human visual-review checklist. Do not capture, inspect, compare, or assess screenshots.
8. Produce the report in §8.5, update both progress records, and stop for the user's review/instruction.

Allow at most three focused fix-and-verify attempts per blocking defect. If it remains unresolved, requires out-of-scope changes, or depends on an unanswered decision, stop and report the evidence and required decision. Do not broaden scope.

### 8.2 Human visual review strategy

The user owns visual assessment. Claude Code must not perform screenshot capture or screenshot-based visual evaluation. For each UI phase, provide:
- the local route(s) to inspect and any role/setup prerequisite;
- a concise checklist derived from that phase's acceptance criteria and `design.md` (responsive layout, content hierarchy, states, interaction, accessibility cues, and visual consistency as applicable);
- any relevant user-run checks, such as real-device behavior or screen-reader smoke tests.

Record the state as **Pending user review**, **Approved by user**, or **Changes requested**. Do not infer approval. If the user reports a problem, classify and handle it under `AGENTS.md` §4.1. Automated Playwright, axe, and Lighthouse checks remain automated quality checks where applicable; they are not screenshot assessment.

### 8.3 Testing strategy

| Change surface | During implementation | Phase gate |
|---|---|---|
| Isolated backend service/module | Focused Jest tests for changed rules | Affected-package lint/typecheck, relevant tests and build; include dependent modules only if contracts changed |
| New/changed API endpoint | Focused Supertest cases for applicable validation/auth/permission/scope/audit/privacy behavior | Endpoint integration tests against real PostgreSQL when persistence is involved; Swagger/DTO verification; broader regression only for shared/high-risk changes |
| Database schema, migration or seed | Prisma validation and focused migration/seed checks | Apply migration to empty test DB and verify seed idempotency when schema/seed behavior changed; verify affected data constraints and workflows |
| Isolated frontend component/route | Focused Jest + React Testing Library for changed states and interactions | Affected frontend lint/typecheck, relevant tests and production build; axe/Playwright for new or materially changed accessible/critical flows |
| Cross-stack user journey or shared contract | Focused tests at each changed boundary | Playwright/E2E for the affected critical journey plus relevant backend/frontend package checks |
| Home/public performance surface | Focused functional/accessibility checks | Apply only the standing Lighthouse/WCAG/metadata gates triggered by §7.0 |
| Unchanged package/surface | No checks unless a dependency is implicated | Do not run or rebuild it merely for completeness |

**Selection rules**

- Tests are selected by changed behavior, not by a fixed ritual. A new endpoint is tested for validation, authentication, authorization, scope, audit and public-data privacy only where each condition applies.
- Integration tests that exercise Prisma persistence, database constraints, transactions or concurrency use a real PostgreSQL test database; do not mock the database for those tests.
- Critical scenarios in Architecture §82 remain mandatory in the phases that introduce or materially change the relevant behavior. They are not rerun in every unrelated phase.
- During implementation, run the narrowest useful test/diagnostic first. At the phase gate, run lint, typecheck, relevant tests and production build for affected packages as applicable.
- Run a broader affected-package regression suite when the phase changes shared infrastructure, cross-module contracts, authorization boundaries, persistence invariants, or another demonstrated high-regression-risk surface. Otherwise, targeted phase tests and the applicable package checks are sufficient.
- Migration-from-empty and seed-idempotency checks apply when schema, migration or seed behavior is introduced or changed, not to unrelated code-only phases.
- Lighthouse runs only when a standing gate in §7.0 is triggered. Do not run it for unrelated phases.
- Do not rerun passing checks unless relevant code changed, a dependent check failed, or the phase gate explicitly requires a final run. Never weaken or delete a test to make it pass.
- Comprehensive repository-wide regression belongs to designated release/integration milestones, not every small phase. Do not add test infrastructure a phase does not need.

### 8.4 Requirement verification

Each report carries a table: **PRD ID → evidence** (test name, API response/assertion, migration/schema check, or user-run check). A requirement with no evidence is a failed criterion. Visual review is recorded separately as user-owned and must not be represented as completed by Claude.

### 8.5 Phase completion report (produce at the end of every phase, then STOP)

```text
Phase:
Status:

Implemented:
- ...

Files Changed:
- ...

Backend:
- ...

Frontend:
- ...

Integration:
- ...

Tests:
- ...

Human Visual Review:
- State: Pending user review / Approved by user / Changes requested
- Routes and checklist provided:
- User feedback (if received):

Requirement Verification:
- <PRD ID> → <evidence>

Issues Found:
- ...

Issues Fixed:
- ...

Acceptance Criteria:
- Implementation gate: PASS / FAIL
- Human visual review: Pending user review / Approved by user / Changes requested / N/A

Next Phase:
- Not executed
```

Save the final report to `docs/verification/phase-NN/report.md`. Then wait for the user's explicit instruction.

---

## 9. Development Rules

The same rules, condensed for daily use, live in `AGENTS.md`. Phase-specific source navigation lives in `PhaseContextMap.md`; consult only the active phase row.

**Phase discipline**
1. Execute exactly one phase, only when the user says so. After the report, stop.
2. One feature/page/section at a time. Do not start, stub or scaffold anything belonging to another phase.
3. Read only the files the phase needs. No repo-wide scans, refactors of unrelated code, or "while I'm here" changes.
4. No placeholders: no dummy routes, empty modules, fake models, unused components, mock data for future work, "coming soon" screens, or nav links to unbuilt pages.
5. If a phase depends on an unresolved `[NC-nn]`, ask first and record the answer. Never guess a requirement, endpoint, field, role or behaviour.
6. If a requirement conflicts with the documents, follow the Architecture Change Protocol (Architecture §91): identify the conflict, prefer the smallest change that preserves the architecture, document the decision, ask before any structural or destructive change.

**Architecture**
7. Backend is the security boundary. Every protected operation is authorised server-side (role → permission → scope). Frontend checks are UX only.
8. No business logic in React components, in Next.js, or in NestJS controllers. Controllers are thin; services hold rules; Prisma stays in the backend.
9. A backend module owns its tables; other modules use its exported service.
10. Never return raw Prisma objects; use request DTOs and response DTOs (Public / Admin / Self variants). Never `SELECT *` for a public endpoint.
11. Derived data stays derived: current position, event status, registration status, member journey, current committee, statistics.
12. Historical records are never hard-deleted by normal admin actions (DATA-01); soft delete + audit + restore.
13. Role and membership status are separate. Registration is not participation. Positions are historical records. Never add `position` to `members`.
14. Multi-step changes run in one transaction; external calls (Supabase, email) are ordered with compensation or best-effort as the phase specifies.

**Data and privacy**
15. Schema changes only through Prisma migrations, reviewed and tested from an empty database. Never hand-edit a database.
16. Private fields never reach the browser and are never "hidden with CSS" (PRIV-05). Verify by inspecting the raw payload.
17. No secrets in git. No hardcoded admin emails. Service-role keys never reach the browser.

**Frontend and design**
18. Server Components by default; Client Components only for interactivity. Server state in TanStack Query, UI state in Zustand, forms in React Hook Form + Zod, one owner per piece of state.
19. Every visual value comes from a `design.md` token. No raw colors, no ad-hoc per-page styling. Every list and section has its empty state.
20. Accessibility is part of "done": semantic HTML, keyboard, focus, labels, contrast, reduced motion.
21. Add shadcn components only when the current phase uses them.

**Quality**
22. Validate on both sides: Zod in the browser, DTO validation on the server. Backend validation is the authority.
23. Rate-limit public write and verification endpoints as the phase specifies.
24. Every new endpoint is documented in Swagger. Every new environment variable is added to `.env.example`.
25. Add a dependency only in the phase that first needs it, after asking why, whether the stack already solves it, bundle and operational cost, and maintenance status (TechStack §49, Architecture §70). Ask the user before adding anything not named in `TechStack.md`.
26. Do not introduce infrastructure for hypothetical scale: no Redis, queues, search engines, microservices, GraphQL, Kubernetes without a concrete requirement.
27. Optimise only after measuring.

**Git**
28. Do not commit or push unless the user asks. When asked: branch `phase/NN-short-name`, commits reference PRD IDs, and the PR description carries the completion report.

## 10. Known Risks / Ambiguities

### 10.1 Needs clarification

| ID | Question | Default if not answered | Needed by |
|---|---|---|---|
| NC-01 | `schema.md` `members` lacks `email`, `phone`, `student_id`, but PRD needs them (EVT-15, PRIV-02/04, APP-01/03). Add them as private-by-default columns? | Yes, add. Requires approval (Architecture §91). | Phase 02 |
| NC-02 | Confirm: no Supabase RLS, no `users` table, `user_id` columns are plain UUIDs without a cross-database FK. | Confirmed as RD-04. | Phase 02 |
| NC-03 | Do the required Neon and Supabase (dev) projects and a Resend account exist, and are they ready for their scheduled phases? Credentials go in `.env` files only, never in chat or git. | The progress record says Neon development and test databases are already in use (ADR 0004); Supabase and Resend readiness still needs confirmation at the phase that first uses each service. | Phases 04 / 13 |
| NC-04 | Are the chapter logo, IEEE CS logo/branding rules (Q-11) and real hero photography available? | Text wordmark fallback recorded as a follow-up. | Phases 01, 09, 16 |
| NC-05 | Permission catalogue: `event.delete` (schema) vs `event.archive` (Architecture); the docs list examples only. | Derive codes per resource from the PRD §3.4 matrix at each phase; record in the ADR. | Every phase adding endpoints |
| NC-06 | How is the Supabase project's JWT signed (asymmetric/JWKS or shared secret)? | Support whichever the project uses; decide in Phase 03. | Phase 03 |
| NC-07 | Login methods (Q-03) and self-registration (Q-04). | Email + password via Supabase invite; approval-only accounts; no Google/IEEE-email login. | Phase 04 |
| NC-08 | Include forgot/reset password? (Not in the PRD; APP-03 needs set-password.) | Include. | Phase 04 |
| NC-09 | Certificates: uploaded designed PDFs or system-generated (Q-07)? | No default; blocks Phase 30. | Phase 30 |
| NC-10 | Seed values for position titles, teams, department scope mapping (Q-10). | Use the examples in `schema.md` §9.3 and PRD §13; confirm. | Phase 25 |
| NC-11 | Language: English only or bilingual (Q-12)? | English only. | Phase 01 |
| NC-12 | Definitions for the stats (who counts as a member, what counts as an event/workshop). | Members = ACTIVE; events = published; workshops = published events in the Workshop category. | Phase 40 |
| NC-13 | Copy: hero supporting text, three pillar names/copy, mission/vision/objectives, "What We Do" cards, FAQ. | Supplied by the user; nothing invented. | Phases 10, 16 |
| NC-14 | Small undefined items: footer heading rows without URL; Privacy/Terms pages; spam-protection method; contact-messages admin view; who edits About; skills/interests; member merge; MEM-21 correction requests; PRIV-06 deactivation requests; registration status values; participation correction; achievements "type" filter; restore window length; hard-delete UI; `/posts`, `/gallery/[album]` routes and nav; "major events" for History; HOME-07 placement; JWT/time zone for display; revoked-certificate display. | Defaults are stated in the phase that needs each one. Hard delete UI is not built. | Named phases |
| NC-15 | Does approval publish, or are review and publish separate steps? | Approval publishes. | Phase 28 |
| NC-16 | NestJS host (Railway/Render/Fly), domain/registrar, account ownership (Q-02), launch date and minimum scope (Q-14), legacy data availability (Q-09), scale (Q-05). | Decide before Phase 45; Q-14 may reorder or cut phases. | Phase 45 |
| NC-17 | Gallery storage and video (Q-08). | Supabase Storage for images, embeds for video. | Phase 37 |
| NC-18 | Rich-text editor and storage format; sanitizer library. | Propose Tiptap + server-side sanitizer; needs approval. | Phase 10 |
| NC-19 | Mapping of the four partner types to `/sponsors` vs `/collaborations`. | INDUSTRY → Sponsors; COMMUNITY/ACADEMIC/TECHNICAL → Collaborations. | Phase 11 |
| NC-20 | `projects` has no tech-stack field (INN-01 needs one). | Reuse `tags` via a `project_tags` junction; needs approval. | Phase 35 |
| NC-21 | Static imagery. The user asked for all relevant frontend images (student gatherings, icons, SVGs, logos) to be downloaded and filed per section (RD-23). `design.md` §7 and HOME-02 say real chapter photography only, no stock. May downloaded photographs be used as temporary stand-ins (which needs a recorded exception to `design.md` §7), or must photographs be real chapter photos that the user supplies? | **Answered 2026-10-02:** downloaded photos may be used as stand-ins during development; the user replaces them as real chapter photos become available. Recorded in ADR 0003 and the FA convention. | Phases 01, 09, 10, 15, 16 |

### 10.2 Risks

| Risk | Impact | Mitigation |
|---|---|---|
| PRD is v0.1 draft with 14 open questions | Rework | Ask at the blocking gate of the phase that needs each answer; defaults recorded |
| Supabase default SMTP is heavily rate-limited | Invite and reset emails fail in staging/production | Custom SMTP through Resend in Phase 45; low-volume use in dev |
| Frontend host request-body limit (about 4.5 MB on Vercel serverless) | Large uploads through the Next proxy fail | Small files (logos) through the proxy; bulk images via signed upload URLs (Phase 37) |
| `@supabase/ssr` cookies are JS-readable by default | Would violate HTTP-only requirement | Server-only Supabase usage with explicit `httpOnly` cookie options; asserted by tests (Phase 04) |
| Prisma with Neon pooling | Migrations or connections misbehave | `DIRECT_DATABASE_URL` for migrations, pooled URL for runtime; verified in Phase 45 |
| Concurrency errors in capacity and bulk operations | Overbooked events, partial issuance | Row lock + transactions with concurrency tests (Phases 22, 24, 30) |
| Very large phases (24, 21, 29) | Context overload, weak verification | Allowed to split at execution time, after asking the user |
| Free-tier limits (image optimisation, DB compute, storage egress) | Cost or throttling | Measure in Phase 44; decide on stored image variants only if needed |
| Logo/photography/branding not available | Visual acceptance blocked | Wordmark fallback, tracked follow-up (NC-04) |
| Font licensing (Neue Montreal) | Legal exposure | Self-host General Sans until a licence is bought (RD-15) |
| Downloaded fonts, images or icons with licences that forbid redistribution, in a public GitHub repository | Legal exposure | Redistribution-compatible licences only; manifest records each source and licence (FA, RD-23); General Sans is fetched at build, not committed |
| In-memory throttling assumes a single backend instance | Ineffective if scaled out | Documented; move to a shared store only if the deployment becomes multi-instance |
| Windows development, Linux CI/production | Path-case and line-ending bugs | Exact filename casing in code; CI on Linux from Phase 00 |
| Time zone display | Wrong event times | Store UTC; display in the chapter time zone (default to be confirmed) |
| Lighthouse variance | Flaky gate | Run on a production build, median of several runs |

## 11. Recommended Decisions

Each is a **proposal**, not a documented requirement. It becomes binding only when the user approves it at the phase named (recorded as an ADR in `docs/decisions/`).

| ID | Decision | Rationale | Confirm at |
|---|---|---|---|
| RD-01 | Two independent npm packages (`backend/`, `frontend/`), no workspace tooling | Only npm is installed; avoids hypothetical infrastructure | Phase 00 |
| RD-02 | Dependency-aware phase order, deviating from the PRD: Members before Events; Certificates after Achievements; public archive pages ship with their content phases; audit viewer and statistics as their own phases; Home is incremental | Foreign keys, member picker, journey sources, no-placeholder rule | Approved with this plan |
| RD-03 | Migrations land with the first phase that uses each table (deviation from `schema.md` §52 numbering) | `schema.md` §52 says to match product phases; PRD Phase 0–1 need `audit_logs`, settings, partners, applications | Approved with this plan |
| RD-04 | No `users` table, no RLS; `user_id` columns hold the Supabase auth UUID with no FK; NestJS is the authorisation authority | Supabase Auth and Neon are separate databases | Phase 02 |
| RD-05 | Backend module layout follows Architecture §16–17; frontend follows Architecture §9. Extra frontend features (settings, partners, contact, organization, history, audit, admin-accounts) are added when first needed | Architecture outranks TechStack on layout | Phase 00 |
| RD-06 | Auth transport: Next.js proxy (**user-selected**). Supabase used server-side only; HTTP-only `SameSite=Lax` cookies; Server Components call NestJS directly; browser calls go through `app/api/proxy/[...path]` with an allow-listed prefix and an Origin/`Sec-Fetch-Site` check; NestJS only validates the JWT | NFR-05 | Phase 04 |
| RD-07 | Original proposal: `docker-compose.yml` with Postgres for local dev/tests and Neon for staging/production. Implementation record: user-approved ADR 0001 variant uses manually provisioned PostgreSQL without Docker Compose; Phase 02 records Neon for development and test databases (ADR 0004). Follow the recorded ADRs; do not recreate the original proposal by assumption. | Real PostgreSQL in tests; avoid unapproved infrastructure changes | Phase 00 (recorded decision) |
| RD-08 | Two backend modules not in Architecture §16: `storage/` (Phase 11) and `statistics/` (Phase 40) | Cross-cutting concerns with a real consumer | Phases 11, 40 |
| RD-09 | Submission status is workflow state; content status mirrored in the same transaction; Approved/Published = APPROVED + `published_at`; Resubmit = RETURNED → SUBMITTED | Resolves duplicate status in `schema.md` | Phase 28 |
| RD-10 | Permissions and role→permission rows are seeded by the phase that introduces the guarded endpoint | No speculative rows | Phase 03 |
| RD-11 | Nav rule and incremental sections: a page's nav item, a Home section, an Overview widget and a profile section ship in the phase that owns their data | No links to unbuilt pages; no placeholder sections | Approved with this plan |
| RD-12 | API conventions: `/api/v1`; public reads by slug; admin reads/writes under `/api/v1/admin/*`; self-service under `/api/v1/me/*`; stable error codes; admin lists offset-paginated with total, public lists cursor-paginated | Public/Admin/Self DTO separation (schema §36); Architecture §46 examples are illustrative | Phase 03 |
| RD-13 | Super Admin bootstrap script uses a pre-created Supabase user id from env; no Supabase admin call until Phase 06 | Keeps Phase 03 free of external calls | Phase 03 |
| RD-14 | Test tooling beyond the stack: React Testing Library, Playwright, axe (dev dependencies only) | Automated browser/E2E and accessibility verification are required where applicable; visual assessment is user-owned | Phase 00 |
| RD-15 | Self-host General Sans unless a Neue Montreal webfont licence is purchased | `design.md` §3 says the scale holds either way | Phase 01 |
| RD-16 | Three.js hero and Lenis are backlog items, not scheduled phases | `design.md` §13 defers the WebGL hero; Lenis is optional per TechStack §7 | Approved with this plan |
| RD-17 | Event and registration status are derived by pure functions plus query predicates (injectable clock), not database views | Prisma has limited view support; testable | Phase 20 |
| RD-18 | Journey is a service composing sources: positions and participations (Phase 25), achievements (source Phase 28), certificates (source Phase 30); the frontend renders new node types in Phases 29 and 32 and ignores unknown types | Incremental delivery, no stored journey | Phase 25 |
| RD-19 | `EmailService` arrives in Phase 13; `NotificationService` (in-app + email) in Phase 28; earlier emails to non-users use `EmailService` directly | Applicants and attendees have no `user_id` | Phase 13 |
| RD-20 | About content lives in `site_settings` (`about.content`) | Schema allows JSONB for site configuration; no new table | Phase 10 |
| RD-21 | Per-achievement visibility stored inside `members.privacy_settings` | PRIV-04 needs it; schema has no per-achievement column | Phase 28 |
| RD-22 | Verification evidence kept in `docs/verification/phase-NN/` (final set committed only when the user asks); Lighthouse via `npx`, no dependency | Traceable, no extra tooling | Phase 00 |
| RD-23 | Static assets live in `frontend/public/assets/<section>/`, one sub-folder per section or page, created by the phase that first uses it; every file is listed in `docs/assets-manifest.md` with source and licence; downloads are approved per phase (Frontend Asset Convention, §7.0) | User instruction. Keeps assets relevant, traceable and licence-clean in a public repository | Phase 01 |

## 12. Backlog (not scheduled; each needs explicit approval)

Three.js/R3F hero (`design.md` §13 defers; HOME-02 is met by a CSS/SVG motif) · Lenis smooth scrolling on public pages · bulk member status update (schema §42) · member merge · correction requests (MEM-21) and deactivation requests (PRIV-06) · comments/reactions (Q-06) · paid registration (NG-01) · Bengali content (Q-12) · Google or IEEE-email login (Q-03) · background jobs with BullMQ/Redis if certificate generation becomes asynchronous · legacy-data import tool (Q-09).
