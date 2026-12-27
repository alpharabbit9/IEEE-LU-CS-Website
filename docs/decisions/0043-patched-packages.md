# 0043 — Patched packages before launch

Date: 2026-12-27 · Phase 45 · Status: accepted (delegated by the user)

## Context

`npm audit` on 2026-12-27 named holes in packages the site runs on. The serious ones:

- Next.js 16.3.7: remote code execution through picture optimisation, which this site uses, and several
  ways to mix up cached pages between visitors;
- `body-parser` and `multer` in the API: a visitor could bring it down with a prepared request;
- `zod`: memory exhaustion while checking oversized input.

## Decision

1. `next` and `eslint-config-next` 16.5.3, `zod` ≥ 4.6.6, `prisma` and its two companions 7.10.1. All are
   minor or patch releases. NestJS and the indirect packages move within the ranges already allowed.
2. The versions were installed and tested in a copy, because the development servers had the packages open.
   Both lock files were then taken over; `npm install` brings a working copy up to date.
3. Major versions are not taken now: Prisma 8 and the next Jest would be changes of their own.

## Consequences

- What `npm audit` still names belongs to command-line and test tools: Prisma's own tool (`mysql2`, a
  driver this project never loads, and `effect`) and Jest. None of it answers visitors.
- Run `npm audit --omit=dev` before every release (`docs/operations/deployment.md`).
