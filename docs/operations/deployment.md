# Deployment

Nothing is deployed yet. The hosting provider, domain and account owners are open (NC-16), so this
describes what to set up once they are decided. Production needs the chapter's explicit go-ahead.

## Three separate copies

| | Development | Staging | Production |
|---|---|---|---|
| Database (Neon) | own project or branch | own project | own project |
| Supabase | own project | own project | own project |
| `APP_ENV` | `development` | `staging` | `production` |
| `NODE_ENV` | `development` | `production` | `production` |
| Search engines | kept out | kept out | allowed |

Copies never share a database, a Supabase project or a secret. The API refuses to start when the
settings contradict each other: staging or production without `NODE_ENV=production`, production without
an https address, or a missing secret.

## Set up one copy

1. **Database:** create it. Keep the pooled address (`DATABASE_URL`) and the direct one
   (`DIRECT_DATABASE_URL`, used for migrations and backups).
2. **Supabase:** create the project with asymmetric JWT signing keys. Under Authentication → URL
   configuration, set the site address and allow its password page as a redirect. Under SMTP, enter
   Resend's server, so that invitations and password emails arrive.
3. **Resend:** verify the sending domain with the SPF and DKIM records it shows. Add a DMARC record.
4. **API** (container host such as Railway, Render or Fly.io): build `backend/Dockerfile`, set the
   variables from `backend/.env.example`, use `/api/v1/health` as health check. Run **one** instance:
   rate limits are counted in its memory.
5. **Website** (Vercel or another Next.js host, folder `frontend`): set the variables from
   `frontend/.env.example`. `PROXY_SHARED_SECRET` is the same in both. Check that the host puts the
   visitor's address last in `x-forwarded-for`; rate limits per visitor depend on it.
6. **First start,** in `backend/` with the settings of this copy: `npm run migrate:deploy`,
   `npm run seed`, `npm run build`, `npm run storage:setup`, then `npm run bootstrap:super-admin`.
7. **Sentry:** two projects (API, website); put their DSNs in the variables. Without a DSN errors are
   only logged.
8. Turn off automatic deployment at both hosts: the workflow below decides the order.

## Deploy

GitHub → Actions → Deploy → Run workflow → staging or production. It migrates the database, starts both
hosts through their deploy hooks and then runs `ops/smoke.mjs` until it passes.

In GitHub, create the environments `staging` and `production`, and require a reviewer for `production`.
Each needs the secrets `DIRECT_DATABASE_URL`, `BACKEND_DEPLOY_HOOK_URL`, `FRONTEND_DEPLOY_HOOK_URL` and
the variables `SITE_URL`, `API_URL`. Protect `main` and require the checks `backend` and `frontend`.

By hand after the first deployment of a copy: sign in, open the dashboard, and invite an address of
your own to see that the email arrives and the link works.

## Go back

Deploy the previous version from the host's own list. Migrations are not undone: each must also suit the
version before it (add first, remove one release later). Only when data was damaged, restore a backup:
[backup-and-restore.md](backup-and-restore.md).

## Before production

- [ ] Example data and pictures are gone: [replace-example-data.md](replace-example-data.md).
- [ ] No `stand-in` row is left in `docs/assets-manifest.md`, or the chapter chose to keep it.
- [ ] `FRONTEND_ORIGIN` is the final https address. It is printed on every certificate.
- [ ] `npm audit --omit=dev` names nothing that answers visitors, in both folders (ADR 0043).
- [ ] Backups run and a restore was practised with production data.
- [ ] [ownership.md](ownership.md) names two owners for every account.
