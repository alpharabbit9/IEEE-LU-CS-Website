# Phase-by-Phase Audit — Step 5

## Audit objective

Review all 47 phase blocks for unnecessary execution overhead, duplicated verification, screenshot-related Claude tasks, excessive cross-phase testing, and scope/acceptance criteria that could be removed without reducing product functionality or engineering quality.

## Outcome

- **47 of 47 phases reviewed.**
- **No product features, PRD requirements, data constraints, security controls, or acceptance criteria were intentionally removed.**
- Two targeted phase-level changes were made (Phases 00 and 43).
- Phase 44 wording was clarified to keep visual evidence user-owned.
- The remaining phase scopes and their feature-specific tests were retained because they provide relevant implementation or milestone evidence.

## Targeted changes

### Phase 00 — Project Foundation & Document Reconciliation

Removed the Playwright screenshot-capture helper and the screenshot-output-pipeline check. Playwright configuration remains for automated functional and E2E tests. Human review is simply to open the empty shell and confirm it renders; any screenshot evidence is optional and user-owned.

### Phase 43 — Dark Mode

Removed the all-route axe run from Phase 43 because Phase 44 already performs the comprehensive accessibility sweep across every public and dashboard route in both light and dark themes. Phase 43 retains theme persistence, no-flash, dark token contrast, focused axe checks for changed components/routes, and Home dark-mode Lighthouse verification.

### Phase 44 — Accessibility & Performance Sweep

Clarified that before/after captures and Lighthouse report screenshots are optional evidence captured by the user. Claude does not capture, inspect, compare, or assess screenshots. Automated axe, Lighthouse, query-plan, and critical-flow checks remain.

## Phase-by-phase disposition

| Phase | Name | Audit result |
|---:|---|---|
| 00 | Project Foundation & Document Reconciliation | Adjusted: removed the screenshot-capture helper and removed the requirement to prove a screenshot output pipeline. Automated Playwright functional/E2E configuration remains. |
| 01 | Design System & App Shell | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 02 | Database Foundation | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 03 | Access Control & Auth Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 04 | Auth Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 05 | Dashboard Shell & Route Protection | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 06 | Admin Accounts & Role Assignment | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 07 | Audit Log Viewer | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 08 | Site Settings & Navigation — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 09 | Site Settings & Navigation — Dashboard, Header & Footer | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 10 | About Page | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 11 | Sponsors & Collaborations — Backend & Storage Foundation | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 12 | Sponsors & Collaborations — Frontend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 13 | Contact Form & Email Service | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 14 | Join Applications — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 15 | Join Applications — Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 16 | Home Page, Part 1 | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 17 | Members — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 18 | Members — Admin Dashboard UI | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 19 | Members — Public Directory, Profile & /me | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 20 | Events — Backend Core | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 21 | Events — Frontend Core | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 22 | Event Registration — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 23 | Event Registration — Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 24 | Event Participation | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 25 | Organization — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 26 | Organization — Dashboard UI | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 27 | Organization — Public Pages & Member Journey | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 28 | Moderation & Achievements — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 29 | Moderation & Achievements — Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 30 | Certificates — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 31 | Certificates — Dashboard UI | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 32 | Certificates — Public Verification & Member Certificates | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 33 | Posts — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 34 | Posts — Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 35 | Projects / Innovations | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 36 | Publications | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 37 | Gallery — Backend | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 38 | Gallery — Frontend & Integration | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 39 | History Timeline | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 40 | Statistics & Impact Numbers | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 41 | Home & Dashboard Overview Completion | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 42 | SEO | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 43 | Dark Mode | Adjusted: removed the duplicate all-route dark-mode axe sweep. Kept theme-specific checks; comprehensive all-route axe coverage in both themes remains in Phase 44. |
| 44 | Accessibility & Performance Sweep | Clarified: visual evidence/screenshots are user-owned and optional; automated axe/Lighthouse/query-plan checks remain. |
| 45 | Observability & Deployment | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |
| 46 | Backups, Ownership & Handover | Retained: phase-specific scope, dependencies, tests and acceptance criteria are relevant to the feature or milestone. No feature or required verification removed. |

## Verification of preserved requirements

The following remain intact in the phase plan and shared gates:

- All 47 phases and their original order.
- Feature scope, dependencies, out-of-scope boundaries, and affected-file boundaries.
- PRD IDs and phase acceptance criteria.
- Backend authorization, validation, audit, privacy, and real-PostgreSQL persistence test requirements where applicable.
- Database migration, constraint, and seed-idempotency checks where schema/seed behavior changes.
- Frontend interaction, accessibility, responsive behavior, and critical E2E requirements where applicable.
- Phase and release testing tiers from §7.0 and §8.3.
- User-owned visual review and the rule that Claude must not perform screenshot assessment.
- Requirement traceability and completion reporting.

## Important boundary

This audit optimizes phase execution instructions; it does not claim to benchmark actual Claude Code token usage. Actual savings depend on repository size, tool output, model behavior, and the phase being executed. Step 6 reconciles the progress records, README setup instructions, historical screenshot references, and the recorded PostgreSQL setup decision. See `DocumentationAuditReport.md`.
