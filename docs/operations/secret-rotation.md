# Changing a secret

When someone with access leaves, once a year, and at once when a secret was seen where it should not be.
Set the new value at the host, restart, check, then make the old one invalid.

| Secret | Where to renew it | Where to set it | What happens meanwhile |
|---|---|---|---|
| `DATABASE_URL`, `DIRECT_DATABASE_URL` | Neon: reset the role's password | API host; GitHub `staging`/`production` and `backups` | The API is down until it has the new one: do both quickly |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API keys: create a second secret key | API host | Nothing, if the old key is deleted last |
| JWT signing keys | Supabase → JWT keys: rotate | nowhere | Nothing; after revoking the old key, people sign in again |
| `PROXY_SHARED_SECRET` | 32 or more random characters | API host **and** website host | Until both match, all visitors share one rate limit |
| `RESEND_API_KEY` | Resend → API keys | API host; Supabase SMTP password | Emails fail between the two steps |
| `SENTRY_DSN` | Sentry → project → client keys | API host, website host | Errors are only logged |
| Deploy hooks | the hosts' settings | GitHub `staging`/`production` | No deployment |
| Backup storage key | the storage provider | GitHub `backups` | The nightly run fails |

A new random secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`

If a secret reached the repository, changing it is the cure; deleting the commit is not.
