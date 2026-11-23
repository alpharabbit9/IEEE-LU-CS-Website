# AGENTS.md — IEEE CS LU SB Chapter Website

Persistent engineering instructions for every Claude Code session on this repository. Read this file first. Then read **only** the section of `plan.md` for the phase you were told to run.

Items tagged **(RD-nn)** are proposals in `plan.md` §11. They become binding once the user approves them (recorded in `docs/decisions/`). Items tagged **(NC-nn)** are open questions in `plan.md` §10: ask the user, never guess. `PhaseContextMap.md` is the navigation index for phase-specific source sections; it does not override the phase block or source documents.

---

## 1. What this project is

The permanent website, archive and member system of the **IEEE Computer Society Leading University Student Branch Chapter**. Three jobs: a public face, a historical archive that survives committee turnover, and a member system whose profiles and "journeys" are **generated from real records** (positions, participation, achievements, certificates, projects, publications, posts).

Stack: Next.js (App Router) + NestJS modular monolith + Prisma + Neon PostgreSQL; Supabase Auth and Storage; Resend; Sentry. Scale about 1,000 users. Greenfield: `backend/` and `frontend/` started empty; everything is built phase by phase.

## 2. Documents and source authority

There is no single blanket precedence order; authority depends on the subject. Use the source that owns the decision:

| File | Authoritative for | Use it for |
|---|---|---|
| `prd.md` | Product requirements | Requirements (cite IDs such as `EVT-14`), permission matrix, URL map and user-visible behavior |
| `Architecture.md` | System architecture | Boundaries, module maps, domain workflows, security, test scenarios (§82), forbidden shortcuts (§90), change protocol (§91) |
| `TechStack.md` | Technology and implementation conventions | Technology/package choices, dependency policy and implementation rules (§52) |
| `schema.md` | Database structure | Tables, relations, constraints, indexes, privacy and migration contract; **wins on database structure** (Architecture §22) |
| `design.md` | Visual system | Tokens, components, imagery, motion and accessibility design rules |
| — | `plan.md` | Authoritative phase order, scope, acceptance criteria, decisions and risks |
| — | `PhaseContextMap.md` | Phase-specific index to the smallest relevant source sections; navigation aid only |
| — | `DevelopmentStatus.md` | Progress tracker: what is done, what is current, what is next. Check it before starting a phase; update it when a phase completes |

Exact filenames matter (Linux CI is case-sensitive): `prd.md`, `Architecture.md`, `TechStack.md`, `design.md`, `schema.md`, `plan.md`. Never edit the source documents unless the user asks. Report gaps instead.

## 3. Phase execution rules (highest priority)

1. Work on **one phase at a time**, and only when the user says **"Proceed to Phase NN"**. Never start the next phase on your own.
2. Before coding, check `DevelopmentStatus.md`, then read this file, the requested phase block, and the matching row in `PhaseContextMap.md`. Resolve the cited PRD IDs and read only the mapped source sections and directly necessary cross-references. Inspect only code the phase touches. Do not scan unrelated modules or read entire documents when a relevant section is sufficient.
3. If the phase block lists **blocking decisions**, ask the user first, then record the answer as a short ADR in `docs/decisions/NNNN-title.md`.
4. Implement **only** the phase's Scope. Do not build anything listed under Out of scope or belonging to a later phase. Do not touch what "Must not touch" lists.
5. Follow the execution-efficiency policy in §4. Resolve blocking defects, report relevant non-blocking defects, and leave unrelated improvements untouched.
6. Complete the applicable automated quality gates and requirement traceability. Visual inspection is user-owned: do not capture, inspect, compare, or iterate on screenshots. Provide the user with the running route and a concise visual-review checklist when the phase changes UI.
7. When implementation and automated gates pass, produce the completion report (template in `plan.md` §8.5, saved to `docs/verification/phase-NN/report.md`), update that phase's **Status** in the `plan.md` tracker, update `DevelopmentStatus.md` (status, implemented, tests, validation, known issues, and user-review state), and **STOP**. Report issues found and fixed honestly. If something failed or was skipped, say so.
8. If a blocker cannot be resolved within the phase, requires an unresolved decision, or needs out-of-scope work, stop and report. Do not widen scope.
9. Phases are dependency-ordered. Do not reorder, merge or skip phases without the user's approval.

## 4. Execution-efficiency and defect policy

The objective is to satisfy the complete phase scope and its quality requirements with the least necessary investigation, context, tool calls, and rework. Efficiency must never weaken security, data integrity, accessibility, required behavior, or acceptance criteria.

### 4.1 Classify findings before acting

Every finding must be placed in exactly one category:

1. **Blocking defect — resolve now.** A failure that prevents an in-scope acceptance criterion or required quality gate from passing; breaks an existing in-scope workflow; introduces a security, authorization, privacy, data-integrity, migration, or reliability risk; or makes the requested feature unusable. Fix it within the current phase and verify the fix.
2. **Relevant non-blocking defect — report, do not expand scope.** A genuine issue related to the current phase that does not prevent its acceptance criteria or required gates from passing. Record its impact and evidence in the completion report and `DevelopmentStatus.md` as appropriate. Do not fix it unless the user explicitly authorizes the extra work or it is reclassified as blocking based on evidence.
3. **Unrelated improvement — leave untouched.** Refactors, cosmetic preferences, optimizations, warnings, cleanup, or feature ideas outside the current phase that do not affect its acceptance criteria. Do not investigate further, modify code, or spend tokens evaluating alternatives. Mention only if it creates a concrete dependency or risk for a later phase.

Do not label preferences or speculative concerns as defects. Do not silently downgrade a blocking defect to avoid work.

### 4.2 Bounded investigation and debugging

- Start from the reported failure or the smallest failing acceptance criterion. Inspect the directly involved files and the relevant call path only.
- Form a concise hypothesis, run the smallest diagnostic that can confirm or reject it, and avoid repeating diagnostics whose result cannot change the next action.
- Fix the root cause rather than layering workarounds. Do not rewrite working code or refactor adjacent modules to make a local fix aesthetically cleaner.
- Allow at most **three focused fix-and-verify attempts per blocking defect**. An attempt means a materially different corrective change, not each command. If still failing, stop and report evidence, attempted fixes, and the decision needed.
- Do not run broad repository scans, full dependency audits, unrelated builds, repeated screenshot checks, or exploratory refactors unless a concrete failure or phase requirement justifies them.
- Do not chase pre-existing warnings or failures unless they block a required gate, are caused by this phase, or create a demonstrated security/data-integrity risk. Record relevant pre-existing blockers separately.
- Do not repeat a passing check unless code affecting that check changes, a dependent check fails, or the phase gate explicitly requires a final run.

### 4.3 Completion and stopping rule

A phase is implementation-complete when its in-scope acceptance criteria and applicable automated quality gates pass, required evidence is recorded, and unresolved findings are classified. User visual review is a separate human-in-the-loop activity for UI phases; it is not performed or simulated by Claude. After reporting, stop and wait for the user's review/instruction.

### 4.4 Implementation and verification workflow

Implement the smallest complete slice → run targeted checks while developing → resolve blocking defects → run the applicable phase gate → verify PRD/architecture/schema requirements with concrete evidence → classify remaining findings → write the completion report → stop.

**Implementation PASS = Scope + Acceptance Criteria + Applicable Automated Gates + Requirement Verification.** User visual review is recorded separately as pending, approved, or changes requested. A successful build alone is not a finished feature.

The applicable automated gates and test baselines are defined in `plan.md` §7.0 and §8.3. Use the change-impact matrix there: run the smallest relevant checks during implementation, then the required phase gate. A package-wide regression run is conditional on demonstrated regression risk; release-wide checks belong to release milestones, not every small phase.

## 5. Scope, placeholders and context discipline

### 5.1 Phase-scoped context loading

- Use `PhaseContextMap.md` as an index, not as a requirement source. Read only the row for the active phase.
- The active phase block in `plan.md` defines scope and acceptance criteria. The source documents define requirements, architecture, technology, schema and visual rules according to §2.
- Find PRD IDs precisely; do not read all of `prd.md` when a few requirement sections are sufficient.
- Read only the mapped sections and necessary definitions they explicitly depend on. Expand context only when a real ambiguity, implementation dependency, failing test or conflict requires it.
- Do not repeat repository-wide scans, document reads, or diagnostics whose outputs are already available and unchanged.
- If the map misses a necessary source section, consult it and record the reason in the completion report; recurring omissions should be corrected in `PhaseContextMap.md` during an approved documentation-maintenance step.
- Never sacrifice requirement traceability or security review to save context. Context efficiency means precise retrieval, not skipping relevant rules.

- **No placeholders.** No dummy routes or endpoints, empty modules, fake or future models, unused components, mock data for later features, "coming soon" pages, or navigation links to pages that do not exist yet.
- **Nav rule (RD-11):** a page's `navigation_items` row, header/footer link, Home section, dashboard Overview widget and profile section ship in the phase that owns the data, always with an empty state.
- No speculative abstractions. Create an interface only when at least two real implementations exist in the current phase. No "repository wrapper" ceremony (Architecture §21).
- No refactors of unrelated code. No drive-by fixes. If you find a defect elsewhere, report it.
- Never invent requirements, fields, endpoints, roles, business rules, integrations or libraries. Unclear → ask, or use the documented default in `plan.md` §10 and say so.
- Keep files small and single-purpose (guide: about 300 lines). No giant controllers, services, pages, utils or component files.

## 6. Architecture rules

**Ownership** (Architecture §89): Next.js = rendering, routing, UI, animation, SEO, browser interaction, client state, form UX. NestJS = business logic, authentication integration, authorization, workflows, validation, API contracts, DB access, transactions, audit, notification orchestration. PostgreSQL = state, relationships, constraints, history. Supabase Auth = identity only. Supabase Storage = binaries only.

**Never** (Architecture §90, TechStack §52):
- business logic in React components, Next.js code or NestJS controllers;
- query PostgreSQL from the browser, or expose Prisma or raw Prisma objects outside the backend;
- store passwords in application tables, hardcode admin emails or department scopes, or use frontend hiding as authorization;
- store current position on `members`, merge role with membership status, merge registration with participation, or store the journey as text;
- put media binaries in PostgreSQL, or hard-delete historical data through normal admin actions;
- bypass Prisma migrations, use `SELECT *` for public endpoints, or hardcode event categories or position ordering in the frontend;
- use JSONB in place of relational modelling (allowed only for notification payloads, site settings, `privacy_settings`, audit before/after);
- build separate moderation systems per content type;
- add Redis, queues, search engines, microservices, GraphQL or Kubernetes, or use Three.js for ordinary UI, or make Lenis global;
- duplicate server state into Zustand or Redux.

**Modular monolith.** A backend module owns its tables; other modules use its exported **service**, never its Prisma model or controller. Dependencies must stay acyclic. If a cycle appears, stop and report.

## 7. Repository layout

```text
backend/   NestJS (independent npm package)   src/{common,auth,access-control,members,organization,events,content,
                                                  submissions,certificates,archive,applications,notifications,
                                                  contact,settings,audit,storage,statistics}; prisma/; test/
frontend/  Next.js (independent npm package)  src/{app,components,features,lib,hooks,stores,types,styles}; e2e/
docs/      decisions/ (ADRs)  verification/phase-NN/ (report.md + verification evidence)
```

- Backend module: `<name>.module.ts`, thin controllers (public and admin separated), services, `dto/` (request **and** response DTOs), colocated `*.spec.ts`.
- Frontend feature: `src/features/<name>/{components,hooks,schemas.ts,types.ts}`. Pages in `app/` stay thin and compose feature components. Shared primitives live in `components/ui` (shadcn), `components/shared`, `components/navigation`, `components/sections`.
- Extra features/modules not in Architecture §9/§16 (settings, partners, storage, statistics…) are created only in the phase that first uses them.

## 8. Backend conventions

- **Pipeline:** middleware → Helmet → authentication → authorization (role → permission → scope) → validation → thin controller → service → Prisma. Controllers receive, validate DTOs, call services, return response DTOs. Services hold every business rule.
- **Global** `ValidationPipe` (whitelist, forbid unknown, transform). Backend validation is the authority; frontend Zod is UX.
- **DTOs:** `CreateXDto`, `UpdateXDto`, `PublicXDto`, `AdminXDto`, `SelfXDto`. Never return a raw entity. Public DTOs are built from explicit field selections.
- **API (RD-12):** base `/api/v1`. Public reads by **slug**; admin under `/api/v1/admin/*`; self-service under `/api/v1/me/*`. Correct HTTP methods and status codes. Every endpoint documented in Swagger (`/api/docs`, non-production).
- **Errors:** one exception filter, one envelope. Classes: 400 validation, 401, 403, 404, 409 conflict, 422 business rule, 429, 500. Stable codes such as `EVENT_CAPACITY_REACHED`, `CERTIFICATE_ALREADY_REVOKED`, `INSUFFICIENT_PERMISSION`, `RESOURCE_OUTSIDE_ADMIN_SCOPE`. No stack traces in production.
- **Pagination:** stable ordering (`created_at DESC, id DESC`). Admin lists: search, filter, sort, offset pagination with total. Public/archive lists: cursor pagination. Never load whole tables.
- **Transactions** for multi-step changes: application approval, bulk certificate issuance, moderation transitions, bulk participation, capacity-limited registration (row lock). External calls (Supabase invite, email) follow the ordering/compensation stated in the phase.
- **Audit** every destructive, publishing, moderation, role, status, position, certificate and settings change via `AuditService` (actor, action, entity, before, after). Audit is append-only.
- **Rate limiting** (`@nestjs/throttler`, in-memory, single instance) on login-related flows, contact, application, event registration, certificate verification, public search.
- **Uploads:** validate by magic bytes, size and destination; server-generated paths; strip EXIF; private files use signed URLs. Never trust client MIME types or filenames.
- **Email:** only through `EmailService` (Resend); templates centralised. Notifications through `NotificationService` once it exists (Phase 28).
- **Logging:** structured, with request id. Never log passwords, tokens, keys or personal data.

## 9. Database conventions

- Follow `schema.md`. Tables `snake_case` plural; PK `id UUID DEFAULT gen_random_uuid()`; FKs `<table_singular>_id`; `created_at`/`updated_at`/`deleted_at`; booleans `is_*`/`has_*`; dates `*_date`, timestamps `*_at`; all timestamps `TIMESTAMPTZ` in UTC.
- Prisma models are singular PascalCase with `@@map("plural_snake_case")`. Explicit relation names when two relations join the same tables.
- Deliberate FK delete rules: `RESTRICT` for required parents and history, `SET NULL` for optional links, `CASCADE` only on pure junction rows. Never cascade across historical entities.
- Soft delete (`deleted_at`) for content/history entities; normal admin delete is a soft delete plus audit plus restore. No hard-delete UI in v1 (NC-14).
- Enforce integrity in the database where possible: unique, FK, CHECK (`end_at >= start_at`, `end_date >= start_date`, `capacity >= 0`, `author_order > 0`).
- **Derived, never stored:** current position, event status, registration status, member journey, current committee, statistics (RD-17, RD-18).
- Migrations only through Prisma; each must apply to an **empty** database; seeds are deterministic and idempotent; never seed fake production members. Migrations land with the first phase that uses each table (RD-03). Permissions are seeded by the phase that adds the guarded endpoint (RD-10).
- Polymorphic references (`submissions.content_type/content_id`) are validated in the service layer. Do not pretend they are foreign keys.
- Before changing an existing table: find every reference (queries, DTOs, seeds, UI), write the migration, update Prisma, update affected code, test existing workflows. Do not silently rename or remove columns.

## 10. Authentication, authorization, privacy

- Supabase Auth authenticates. NestJS validates the JWT, then **resolves the principal from the database** (`sub` → `members.user_id` → roles → permissions → admin scopes). Ignore any role claim inside the token.
- **Auth transport (RD-06, user-selected):** Supabase is used **server-side only**; the session lives in HTTP-only `SameSite=Lax` cookies on the Next origin; Server Components call NestJS directly with the token; browser calls go through `app/api/proxy/[...path]` (allow-listed `/api/v1/` prefix, Origin / `Sec-Fetch-Site` check on mutations, no cookie passthrough). The browser never holds a bearer token. The proxy only forwards; it contains no business logic.
- Roles: `MEMBER`, `DEPARTMENT_ADMIN`, `EXECUTIVE_ADMIN`, `SUPER_ADMIN`. Membership status (`APPLICANT`, `ACTIVE`, `ALUMNI`, `INACTIVE`) is separate and is never used for authorization.
- Permission codes are granular `resource.action` (for example `event.publish`, `certificate.revoke`, `audit.read`). Department Admin access = permission **and** admin scope (content domain stored in `admin_scopes`). Executive Admin cannot manage admins or Super Admins; the last Super Admin cannot be removed.
- Every protected operation is authorised on the server. Frontend permission checks only shape the UI.
- **Privacy:** private fields (email, phone, student ID, internal ID, admin notes, application data, proof files) never reach public responses and are never merely hidden with CSS. Member-controlled visibility (email, phone, batch, bio, social links, individual achievements) is enforced in the API. Verify by inspecting the raw response body.
- Members edit only: preferred name, photo, bio, social links, privacy toggles. Positions, membership status, IEEE status, participations, certificates and official achievements are admin-controlled.

## 11. Frontend conventions

- **Server Components by default.** Client Components only for interactivity, browser APIs, local state, animation or client data management. `next/image`, `next/font`, layouts, `loading.tsx`, `error.tsx`, metadata APIs.
- **API access:** component → feature hook → TanStack Query → `lib/api/*` client → NestJS. No raw URLs in components. Server Components use the server client.
- **State ownership:** server state = TanStack Query; UI state = Zustand (sidebar, modals, preferences); forms = React Hook Form + Zod; data = PostgreSQL. Never mirror API data in Zustand. No Redux.
- **Design:** every color, size, spacing, radius, shadow and motion value comes from a `design.md` token defined in `styles/tokens.css` (light **and** dark) and mapped in the Tailwind theme. No raw hex, no per-page ad-hoc styling. Status colors follow `design.md` §2.4. Text on `primary-*` fills uses `text-on-primary` (dark ink), never white.
- **shadcn/ui** is a foundation, not the final look: add only the components the current phase uses, then style them to the tokens.
- **States:** every list and section has an empty state (icon + `text-muted` line); loading uses skeletons, not spinners; errors are plain language (ADM-01). Sections with no data hide or show the documented empty message. Never render broken or invented content.
- **Accessibility (WCAG 2.1 AA):** semantic HTML, skip link, labelled controls, visible focus ring (2px `text-primary`, 2px offset, never removed), contrast per `design.md` §10, keyboard operation for menus, dialogs, drawers, lightbox and timeline, `aria-live` for form errors.
- **Motion:** Framer Motion for reveals and micro-interactions only; every animation respects `prefers-reduced-motion` (count-up shows the final value, the marquee becomes a static row). Lenis and Three.js are not used unless the user approves the backlog items (RD-16).
- Public pages are server-rendered with per-page metadata. Dashboard, `/me` and verification result pages are `noindex`.
- Images: real chapter photography only (no stock); crops hero 21:9, cards 16:9, members 1:1, gallery masonry uncropped; always alt text; lazy-load below the fold.
- Exception (NC-21, ADR 0003 §9): until the chapter supplies photos, relevant downloaded photos may be used as development stand-ins under the Frontend Asset Convention (`plan.md` §7.0): files in `frontend/public/assets/<section>/`, licence allows a public repo, listed for the user's OK before download, marked `stand-in` in `docs/assets-manifest.md`.
- Language: English only for v1 unless the user says otherwise (NC-11).

## 12. Testing expectations

Use the change-impact strategy in `plan.md` §8.3. Tests are selected by the behavior and files changed, not by habit.

- **Backend:** Jest + Supertest. Integration tests that exercise persistence, Prisma queries, constraints, transactions or concurrency use a real PostgreSQL test database, not a mocked database.
- **Endpoint coverage:** test only applicable conditions for that endpoint: input validation (400); authentication (401) when protected; role/permission (403) when protected; Department Admin scope denial when scoped; audit persistence when the action is auditable; and explicit public DTO privacy checks when data is public. Do not add meaningless cases for conditions an endpoint does not support.
- **Frontend:** Jest + React Testing Library for changed forms, state transitions, interaction and keyboard behavior. Playwright for critical user journeys and cross-boundary flows affected by the phase. axe for new or materially changed routes/components where applicable.
- **Critical domain scenarios:** Architecture §82 scenarios remain mandatory in the phases that implement or materially change those behaviors. They are not a requirement to rerun every scenario in every phase.
- During implementation, run focused tests for the changed module/component and the narrowest useful lint/typecheck command. At the phase gate, run lint, typecheck, tests and production build for each affected package as applicable; include directly dependent packages only when an interface or shared contract changed.
- Run the broader affected-package regression suite when the phase changes shared infrastructure, cross-module contracts, authorization boundaries, persistence invariants, or another demonstrated high-regression-risk surface. Otherwise, targeted phase tests plus required package checks are sufficient.
- Run database migration-from-empty and seed-idempotency checks when schema/migration/seed behavior is introduced or changed. Do not repeat them for unrelated code-only changes.
- Run Lighthouse only for the surfaces and thresholds specified by the standing gates in `plan.md` §7.0. Do not run it on unrelated phases.
- Do not rerun a passing check unless relevant code changed, a dependent check failed, or the phase gate explicitly requires the final run. Never weaken or delete a test to make it pass.
- CI/release-wide validation remains comprehensive at the designated integration/release milestone; it is not a reason to run every expensive suite after every small edit.
- Do not add test infrastructure a phase does not need.

## 13. Human visual review (user-owned)

- Claude Code must not capture, inspect, compare, or assess screenshots, and must not run a screenshot-driven visual-fix loop.
- For UI phases, provide the user with the local route(s), relevant role/setup prerequisites, and a concise visual-review checklist derived from the phase acceptance criteria and `design.md`.
- The user performs visual review in the browser, including responsive layouts, relevant UI states, visual polish, and real-device checks where appropriate.
- Record review as **Pending user review**, **Approved by user**, or **Changes requested**. Never claim approval unless the user explicitly provides it.
- If the user reports a visual defect, classify it under §4.1. Fix it only when it blocks an acceptance criterion or the user explicitly requests the change; then run relevant automated checks.
- Automated Playwright, axe, and Lighthouse checks remain applicable where required. They are automated functional/accessibility/performance checks, not screenshot assessment.

## 14. Dependencies

Before adding any package, answer: what problem, can the existing stack solve it, does it add a second source of truth, bundle and operational cost, is it maintained, is it needed **now**. Add it only in the phase that first needs it. **Ask the user before adding anything not named in `TechStack.md`** (candidates already flagged: `sharp`, a rich-text editor and sanitizer, a QR library, a PDF library, Playwright, axe, React Testing Library). No infrastructure for hypothetical scale.

## 15. Documentation rules

- Every new endpoint: Swagger decorators with DTOs and error codes. Every new environment variable: `.env.example` (names only, with a comment).
- Record approved architectural or schema decisions as ADRs in `docs/decisions/` before implementing them (Architecture §91). Do not silently change architecture.
- Keep `plan.md` current only in two ways: the tracker status, and factual corrections the user approved.
- Keep `DevelopmentStatus.md` current in the same change that completes a phase: status, implemented, tests, validation, known issues.
- Comments explain non-obvious *why*. Do not narrate code. Match the surrounding style and density.

## 16. Git and code quality

- **Do not commit or push unless the user asks.** When asked: branch `phase/NN-short-name`, small logical commits that cite PRD IDs, imperative messages; PR description = the completion report.
- ESLint, Prettier and TypeScript strict must pass. No `any` without a comment explaining why. No dead code, no commented-out code, no `console.log` in committed code (use the structured logger).
- CI order: install → lint → type check → tests → build → `prisma validate`.
- Never rewrite history, force-push, or skip hooks unless the user explicitly instructs it.

## 17. Secrets, environments and test data

- Never commit secrets: `DATABASE_URL`, `DIRECT_DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `RESEND_API_KEY`, `SENTRY_DSN`, and anything else sensitive. Only browser-safe values may use `NEXT_PUBLIC_`. The service-role key never reaches the browser.
- The user supplies credentials in local `.env` files. Do not ask for them in chat, and do not print them.
- Development, staging and production are isolated; development must never point at production. Do not touch production or deploy to production without explicit instruction.
- Test users and passwords are created for the dev/test environment only, recorded in seed/example-config files, and never reused from a real service. Do not repeat credential values in reports or chat.

## 18. When something is unclear or conflicts

1. Consult the authoritative source for the type of question: `prd.md` for product behavior and requirements; `Architecture.md` for system boundaries and domain workflows; `TechStack.md` for technology/package choices; `schema.md` for database structure and constraints (schema wins for DB structure); `design.md` for visual tokens and component styling; `plan.md` for phase scope/order and acceptance criteria.
2. Check `plan.md` §10–§11 for a recorded default or decision.
3. If still unclear: stop, state the conflict, propose the smallest change that preserves the architecture and historical integrity, and **ask the user**. Never weaken security, remove historical relationships or expose private fields to make something easier.

## 19. Domain rules to keep in mind

- Positions are historical records (member, title, team, session, start, end). Ending a position never deletes it. Only Executive Admin and above assign or end positions.
- Event status (Upcoming / Ongoing / Completed) is derived from `start_at` / `end_at`; registration status (Coming Soon / Open / Closed / Full) is derived from enabled flag, dates, capacity and count. Event slugs include the year and are immutable; member slugs are immutable and never reused.
- A registration becomes a participation only when an admin confirms attendance; participation (with role) feeds the journey and certificate eligibility. External attendees are recorded by name/email; no fake member rows.
- Posts, projects, achievements and publications share one submission workflow: DRAFT → SUBMITTED → UNDER_REVIEW → APPROVED (published) | RETURNED → SUBMITTED | REJECTED | ARCHIVED. Returned and rejected require reviewer feedback. Achievement proof files are private.
- Certificates come only from a participation or an achievement, carry a random non-sequential verification code, and are revoked, never deleted. `/verify/[code]` returns VALID, REVOKED (with date) or INVALID, exposes only the allowed public fields, and is rate-limited.
- Partners (sponsors and collaborations) are one entity with four types; past partners are archived, not deleted.
- The Home page is built incrementally; each section arrives with the phase that owns its data.
