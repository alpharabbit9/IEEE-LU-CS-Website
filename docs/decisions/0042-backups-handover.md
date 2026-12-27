# 0042 — Backups and handover (Phase 46)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26). Storage provider
and owners remain open (NC-16).

1. **Nightly `pg_dump`, encrypted with a public key** before it leaves the runner. Whoever holds the
   storage cannot read it, and the server cannot either. Kept for 90 days by a rule of the storage.
2. **Never a GitHub artifact:** on a public repository everybody could download it.
3. **Restore only into an empty database.** The script refuses anything else.
4. **Files are exported separately** (`storage:export`), since database backups do not hold them.
5. **Guides** are text without pictures, so they stay right when a page changes its looks.
