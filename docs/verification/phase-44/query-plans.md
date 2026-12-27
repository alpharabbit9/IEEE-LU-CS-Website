# Lists at realistic size

2026-12-27, PostgreSQL 18 on the development computer: 1,035 members, 421 events, 16,106 participations,
6,036 registrations, 20,262 log entries. `auto_explain` recorded every query of each request. Times
include signing the request in.

| Request | Answer | Slowest query |
|---|---|---|
| `/members`, also with a search | 24–84 ms | 1.7 ms |
| `/alumni` | 18 ms | 0.6 ms |
| `/events`, also by status | 21–44 ms | 1.0 ms |
| `/posts`, `/projects`, `/publications`, `/achievements` | 47–111 ms | 0.3 ms |
| `/gallery`, `/history`, `/team` | 55–125 ms | 0.6 ms |
| `/admin/members`, with a search | 100–146 ms | 11.6 ms |
| `/admin/events` | 32–69 ms | 1.0 ms |
| `/admin/audit-logs`, first and 40th page | 48–81 ms | 20.3 ms |
| `/admin/submissions`, certificates, applications, messages | 39–76 ms | 0.2 ms |
| `/events/<slug>` | 191 ms | 8.9 ms |

**No index was added.** PostgreSQL reads `members` and `events` as a whole because they fit into a few
pages; that takes about a millisecond and an index would not be used. Counting the activity log for its
page numbers reads all of it (about 6–20 ms); an index cannot avoid that.

**To watch:** the number of registrations of one event is counted by grouping the whole table (Prisma’s
way of counting relations), 6 ms at 6,000 rows. It is part of the lock that keeps an event from being
overbooked, so it was left alone. Look again near 50,000 registrations.
