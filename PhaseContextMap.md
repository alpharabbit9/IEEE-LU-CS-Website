# Phase Context Map — IEEE CS LU SB Chapter Website

> Purpose: a navigation index for loading only the source material needed by the active phase. This file does not replace `plan.md` phase scope or any source specification. Read only the active phase row and follow its references.

## Context-loading rules

1. Start with `DevelopmentStatus.md` for the current accepted progress, then `AGENTS.md`, then the requested phase block in `plan.md`, then **only the matching row below**.
2. The phase block is the implementation brief: its Scope, Out of scope, dependencies, blocking decisions, testing tasks and acceptance criteria control the work. The map only identifies supporting source sections.
3. Locate cited PRD requirement IDs precisely. Do not read all of `prd.md` just because a phase cites several IDs. Read the relevant requirement paragraphs, their immediately necessary definitions, and linked permission/URL/data rules.
4. Read only the named sections and subsections in the reference documents. If a referenced section points to a necessary definition elsewhere, follow that reference narrowly. Do not read an entire document by default.
5. Inspect existing code only after identifying the phase's implementation surface; follow imports/call paths only as far as needed to implement or verify the phase.
6. Do not reload a document or repeat a repository scan if the needed information is already available in the current session and has not changed. Re-open it when a decision, contradiction, or new evidence requires it.
7. If the map omits a genuinely necessary section, consult that section and record the reason in the phase report. Do not force an incomplete map when implementation evidence demonstrates a missing dependency.
8. If two sources conflict, apply the authority rules in `AGENTS.md` §2 and `plan.md` §2; do not resolve a material product/security decision by guessing. Ask the user when required by an `[NC-nn]` or unresolved conflict.
9. `design.md` is authoritative for visual tokens and component styling. `schema.md` is authoritative for database structure and constraints. `prd.md` is authoritative for product requirements. `Architecture.md` is authoritative for system boundaries and domain workflows. `TechStack.md` is authoritative for technology/package choices and implementation conventions. `plan.md` is authoritative for phase order, scope and acceptance criteria.
10. This map is a starting index, not a reason to skip acceptance criteria or domain invariants. Verify every in-scope requirement using the smallest sufficient evidence.

## Phase-specific context map

| Phase | Primary PRD IDs / decisions | Read only these supporting sections initially |
|---|---|---|
| 00 — Project Foundation & Document Reconciliation | RD-01, RD-07, RD-14, NC-03 | `Architecture.md` §§2, 5–6, 16–18, 46–52, 63, 70–71, 81; `TechStack.md` §§2, 13–16, 43–46, 49–54; `plan.md` §§2–3, 10–11; `README.md` and ADR 0001 for the recorded PostgreSQL setup decision. Read `schema.md` only for the approved Prisma/database setup decision. |
| 01 — Design System & App Shell | NFR-10, NC-04, RD-15 | `design.md` §§1–13; `Architecture.md` §§7–8, 12–15, 60–62; `TechStack.md` §§3–8, 40–41. |
| 02 — Database Foundation | NC-01, NC-02, RD-03, RD-04, RD-10 | `schema.md` §§2–9 plus naming/timestamp rules §§4–6; `Architecture.md` §§3.1–3.4, 22–23, 74–75; `TechStack.md` §§17–19. |
| 03 — Access Control & Auth Backend | IA-01, ROLE-01..03, NC-06, RD-12, RD-13 | `Architecture.md` §§18–26, 44, 49–51, 79–80, 82; `schema.md` §§2.2–2.3, 7–8, 23; `TechStack.md` §§14–15, 20–24, 26–29; PRD role/permission matrix §§3.2–3.4. |
| 04 — Auth Frontend & Integration | APP-03, NFR-05, NC-03, NC-07..08, RD-06 | `Architecture.md` §§7–8, 11, 24, 51, 78; `TechStack.md` §§3, 20, 38–39, 43–44; `design.md` §§2–5, 9–10. |
| 05 — Dashboard Shell & Route Protection | ADM-02, ADM-04 | `Architecture.md` §§7–12, 24–26, 72–73, 79; `TechStack.md` §§3, 9, 11, 20–24, 37–40; `design.md` §§2–5, 9–10. |
| 06 — Admin Accounts & Role Assignment | ADM-01, ADM-03 | `Architecture.md` §§24–26, 44, 49, 79; `schema.md` §§7–8, 23; `TechStack.md` §§20–22, 27, 34. |
| 07 — Audit Log Viewer | ADM-01, ADM-02, ADM-06, ROLE-03 | `Architecture.md` §§44, 72–74; `schema.md` §23 and §§29–32; `TechStack.md` §§19, 21, 34; `design.md` §§2–5, 9–10. |
| 08 — Site Settings & Navigation — Backend | ADM-07, FOOT-01, NC-05, NC-14 | `Architecture.md` §§17, 46–48, 74, 79; `schema.md` §§24–25, 32; `TechStack.md` §§17–19, 23–26; PRD footer/navigation requirements §§4–5. |
| 09 — Site Settings & Navigation — Dashboard, Header & Footer | FOOT-01, NFR-01, NC-04, NC-14 | `design.md` §§2–6, 9–10; `Architecture.md` §§7–12, 72–73; `TechStack.md` §§3–5, 9, 11, 37–42; PRD navigation/footer requirements §§4–5. |
| 10 — About Page | ABT-01..05, NC-13, NC-14, NC-18, RD-20 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 59–62; `TechStack.md` §§3–5, 11, 40–42; PRD About requirements §5.3 and any cited data/content definitions. |
| 11 — Sponsors & Collaborations — Backend & Storage Foundation | SPO-01, SPO-02, SPO-04, NFR-06, NC-05, NC-19, RD-08 | `Architecture.md` §§35–36, 39, 46–50, 53, 74–75; `schema.md` §§18–19, 29–32; `TechStack.md` §§17–19, 23–28, 32; PRD sponsors/collaborations §10.3. |
| 12 — Sponsors & Collaborations — Frontend | SPO-01, ADM-03 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 39, 72–73; `TechStack.md` §§3–5, 9, 11, 37–40; PRD sponsors/collaborations §10.3. |
| 13 — Contact Form & Email Service | CON-01..03, NC-03, NC-14, NG-06 | `Architecture.md` §§42–43, 46–50, 63; `schema.md` §26 plus §§29–32; `TechStack.md` §§23–28, 31, 33–34; PRD contact §5.4 and non-goals §2.2. |
| 14 — Join Applications — Backend | APP-01, APP-02, APP-04..05, NC-01 | `Architecture.md` §§40–41, 42–44, 46–50, 53, 74–75; `schema.md` §§7, 21–23, 29–32; `TechStack.md` §§17–19, 20–28, 31, 34; PRD join applications §12.1. |
| 15 — Join Applications — Frontend & Integration | APP-01, ADM-02 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 40–41, 72–73; `TechStack.md` §§3–5, 9, 11, 12, 37–40; PRD join applications §12.1. |
| 16 — Home Page, Part 1 | HOME-01..04, HOME-10, HOME-12, HOME-14, NC-04, NC-13, NC-21, RD-11 | `design.md` §§2–8, 10, 13; `Architecture.md` §§7–15, 56, 59–62; `TechStack.md` §§3–8, 11, 40–42; PRD Home §5.1. |
| 17 — Members — Backend | MEM-01, MEM-19..21, PRIV-01..02, PRIV-04, PRIV-06, ALU-01..02, IA-01, NC-01, NC-14, RD-02 | `Architecture.md` §§23–26, 29–30, 44, 49, 74–80, 82; `schema.md` §§2, 7–8, 20, 23, 29–32; `TechStack.md` §§17–27, 34; PRD §§3, 7 (especially privacy and alumni subsections). |
| 18 — Members — Admin Dashboard UI | ADM-01, ADM-03 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 72–74; `TechStack.md` §§3–5, 9, 11, 37–40; PRD admin dashboard §12 and member administration requirements. |
| 19 — Members — Public Directory, Profile & /me | MEM-01, MEM-14, MEM-19..20, PRIV-04, ALU-02..03, IA-01, NC-14, RD-11 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 26, 29–30, 77, 79; `schema.md` §§7, 9, 27, 29–32; `TechStack.md` §§3–5, 11, 20–24, 37–42; PRD §7. |
| 20 — Events — Backend Core | EVT-01, EVT-05, IA-02, NC-05, RD-17, SPO-02 | `Architecture.md` §§23, 27, 46–50, 53–54, 58, 74–75, 82; `schema.md` §§10, 19, 29–32; `TechStack.md` §§17–19, 23–28, 34; PRD §6. |
| 21 — Events — Frontend Core | EVT-01, EVT-06, HOME-05, HOME-14 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 27, 58, 62; `TechStack.md` §§3–5, 9, 11, 37–41; PRD §§4, 6. |
| 22 — Event Registration — Backend | EVT-11, EVT-13, EVT-16..18, NC-14, NG-01 | `Architecture.md` §§27–28, 42–44, 46–50, 53–54, 74–75, 82; `schema.md` §10 and §§22–23, 29–32; `TechStack.md` §§17–19, 23–28, 34; PRD §6. |
| 23 — Event Registration — Frontend & Integration | EVT-11, EVT-13, EVT-15 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 27–28, 46–48; `TechStack.md` §§3–5, 11–12, 23–26, 37–40; PRD §6. |
| 24 — Event Participation | EVT-12, EVT-18, DATA-01, NC-14 | `Architecture.md` §§27–29, 44, 53–54, 74–75, 82; `schema.md` §§2.5–2.6, 10, 27, 29–32; `TechStack.md` §§17–19, 23–27, 34; PRD §§6.4, 7. |
| 25 — Organization — Backend | ALU-04..05, DATA-03..04, MEM-07, MEM-15, MEM-17..18, NC-10, RD-18 | `Architecture.md` §§23, 29–30, 44, 46–50, 53, 74–80, 82; `schema.md` §§9, 20, 23, 27, 29–32; `TechStack.md` §§17–27, 34; PRD §§7.3, 7.6 and cited organization requirements. |
| 26 — Organization — Dashboard UI | MEM-15 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 29–30, 72–73; `TechStack.md` §§3–5, 9, 11, 37–40; PRD organization/position administration requirements cited in the phase block. |
| 27 — Organization — Public Pages & Member Journey | ALU-03, HOME-06, IA-03, MEM-01..02, MEM-04, MEM-07, MEM-10, MEM-14 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 29–30, 38, 56, 77, 82; `schema.md` §§9, 20, 27, 29–32; `TechStack.md` §§3–5, 11, 37–42; PRD §7 and public URL map §4.2. |
| 28 — Moderation & Achievements — Backend | ACH-01..02, ACH-04, MEM-08, SUB-01..05, SUB-07, NC-05, NC-14..15, PRIV-04, RD-02, RD-09, RD-21 | `Architecture.md` §§31–34, 42–44, 46–50, 53, 74–75, 80, 82; `schema.md` §§12, 14–15, 23, 29–32; `TechStack.md` §§17–27, 31, 34; PRD §§8.1, 8.4. |
| 29 — Moderation & Achievements — Frontend & Integration | ACH-03, ADM-02, HOME-09, MEM-08, SUB-03, SUB-06 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 32–33, 72–74; `TechStack.md` §§3–5, 9, 11–12, 37–40; PRD §§8.1, 8.4 and cited admin requirements. |
| 30 — Certificates — Backend | CER-01, CER-03..04, CER-06..10, NC-09, NC-14, RD-02 | `Architecture.md` §§34–36, 42–44, 46–50, 53, 74–76, 82; `schema.md` §§12, 16, 23, 29–32; `TechStack.md` §§17–28, 31–34; PRD §11. |
| 31 — Certificates — Dashboard UI | CER-01, CER-07, CER-09 | `design.md` §§2–5, 9–10; `Architecture.md` §§7–12, 34, 72–73; `TechStack.md` §§3–5, 9, 11, 37–40; PRD §§11–12. |
| 32 — Certificates — Public Verification & Member Certificates | CER-04, CER-08, CER-10, MEM-09, PRIV-03 | `design.md` §§2–7, 9–11; `Architecture.md` §§7–12, 26, 34, 49–50, 76–78, 82; `schema.md` §16 and §§29–32; `TechStack.md` §§3–5, 20–28, 37–42; PRD §§7, 11. |
| 33 — Posts — Backend | POST-01, POST-05, MEM-13, SUB-05, NC-05, NC-14 | `Architecture.md` §§31–33, 42–44, 46–50, 53, 74–75, 80, 82; `schema.md` §§14–15, 23, 29–32; `TechStack.md` §§17–27, 31, 34; PRD §§8.1–8.2. |
| 34 — Posts — Frontend & Integration | POST-01..02, HOME-07, MEM-13, NC-14 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 31–33, 72–73; `TechStack.md` §§3–5, 9, 11–12, 37–40; PRD §§8.1–8.2. |
| 35 — Projects / Innovations | INN-01, INN-03, HOME-08, MEM-11, NC-14, NC-20 | `design.md` §§2–7, 9–10; `Architecture.md` §§31–33, 42–44, 46–50, 74–75, 80; `schema.md` §§11, 15, 23, 29–32; `TechStack.md` §§17–27, 31, 34; PRD §§8.1, 8.3. |
| 36 — Publications | PUB-01, PUB-04..05, MEM-12, SUB-07 | `design.md` §§2–7, 9–10; `Architecture.md` §§31–33, 42–44, 46–50, 74–75, 80; `schema.md` §§13, 15, 23, 29–32; `TechStack.md` §§17–27, 31, 34; PRD §§8.1, 9. |
| 37 — Gallery — Backend | GAL-01..02, GAL-04, GAL-06, NC-17 | `Architecture.md` §§35–37, 46–50, 74–75; `schema.md` §§17, 23, 29–32; `TechStack.md` §§17–19, 23–28, 32, 34; PRD §10.2. |
| 38 — Gallery — Frontend & Integration | GAL-01, NC-14 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 35–37, 62; `TechStack.md` §§3–5, 9, 11, 32, 37–41; PRD §10.2. |
| 39 — History Timeline | HIS-01, HIS-05, NC-14 | `design.md` §§2–7, 9–10; `Architecture.md` §§7–12, 3.3, 38, 74–76; `schema.md` §§20, 29–32; `TechStack.md` §§3–5, 11, 17–19, 37–42; PRD §10.1. |
| 40 — Statistics & Impact Numbers | HOME-04, HOME-13, ABT-04, ADM-07, NC-12, RD-08 | `Architecture.md` §§56–58, 61, 74; `schema.md` §§27–29; `TechStack.md` §§11, 35–36, 41; `design.md` §§2–5, 9–10; PRD Home/About/admin-statistics requirements cited by the phase. |
| 41 — Home & Dashboard Overview Completion | HOME-01, HOME-07, ADM-02, ADM-07, NC-14 | `design.md` §§2–8, 10, 13; `Architecture.md` §§7–12, 56, 59–62, 72–73; `TechStack.md` §§3–8, 11, 37–42; PRD §5.1 and admin dashboard §12. |
| 42 — SEO | NFR-04, NFR-11, IA-01..02 | `Architecture.md` §§7–8, 59, 61, 76–77; `TechStack.md` §§3, 41–43; `design.md` §12; PRD §§4.2, 14. |
| 43 — Dark Mode | NFR-09 | `design.md` §§2–5, 9–10; `Architecture.md` §§7, 12–13; `TechStack.md` §§3–5, 6, 9. |
| 44 — Accessibility & Performance Sweep | NFR-01, NFR-10 | `design.md` §§2–10; `Architecture.md` §§60–62; `TechStack.md` §§40–41; PRD §14. |
| 45 — Observability & Deployment | NC-16, NC-21 | `Architecture.md` §§6, 42–44, 49–52, 63–65, 70–71; `TechStack.md` §§2, 33–35, 43–45; `plan.md` deployment/asset rules and the Phase 45 block. |
| 46 — Backups, Ownership & Handover | NC-16, NFR-08 | `Architecture.md` §§6, 63–65, 74–75; `TechStack.md` §§43–45; `schema.md` §§29–32; `README.md`; `plan.md` Phase 46 block. |

## When more context is justified

Read beyond the map only when one of these is true:
- the phase block explicitly references an additional section or document;
- an acceptance criterion cannot be interpreted from the mapped material;
- implementation reveals a direct dependency or invariant not covered by the map;
- a test fails and the relevant call path or contract must be traced;
- a conflict or unresolved decision requires consulting the authoritative source.

When expanding context, read the smallest relevant section, not the whole file. Record any recurring missing reference so this map can be corrected during the final documentation audit.
