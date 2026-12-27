# When something is wrong

Start with `https://<API>/api/v1/health` and `node ops/smoke.mjs <website> <API>`: they tell which part
is down. Every error page and API answer names a reference or `requestId`; the same id is in the API's log
line and, as `request_id`, in Sentry.

| What you see | Likely cause | What to do |
|---|---|---|
| `db: down`, status 503 | Neon asleep, password changed, limit reached | Neon's status page and dashboard; the API recovers by itself |
| The API does not start | A setting is missing or wrong | The last log line lists each by name |
| Pages open but show no records | The website cannot reach the API | `API_BASE_URL` at the website host; the API's health |
| Nobody can sign in | Supabase paused (free plan, no use for a week) or its keys changed | Resume the project |
| "Too many requests" for everybody | `PROXY_SHARED_SECRET` differs between the two hosts | Set the same value in both |
| Invitations do not arrive | Resend: domain not verified, limit reached | Resend → Emails; SPF and DKIM records |
| A change is not on the page | Public pages may be up to a minute old | Wait a minute, reload |
| Pictures are missing after a move | The buckets were not copied | [backup-and-restore.md](backup-and-restore.md) |
| Something was removed by mistake | Removing only hides it | Restore it in the dashboard, see the [admin guide](admin-guide.md) |
| Who changed this? | | Dashboard → Activity log |

## Logs

One JSON object per line: `timestamp`, `level`, `message`, `request_id`, `version`, and for requests
`method`, `route`, `status_code`, `error_code`, `response_time_ms`, `user_id`. They contain no names,
addresses or tokens. Keep it that way.

## Working on the code

Rules: `AGENTS.md`. First steps: `README.md`. Decisions and their reasons: `docs/decisions/`.
Database changes only through Prisma migrations; try each on an empty database and on a copy with data.
