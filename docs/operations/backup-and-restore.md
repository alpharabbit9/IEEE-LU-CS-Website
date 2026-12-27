# Backup and restore

A backup has two parts. The database holds every record; the uploaded files are in Supabase Storage and
are **not** in the database backup. Both contain personal data.

## Database: every night

`.github/workflows/backup.yml` runs `ops/backup.sh` at 02:30 (Dhaka). It dumps the database, checks the
dump, encrypts it for the chapter's key and sends it to the chapter's storage. It is off until set up:

1. Make a key pair on a computer that is not the server: `gpg --quick-generate-key "Chapter backups"`.
   Export the public half (`gpg --armor --export`) and keep the private half and its passphrase with
   two people, not on GitHub. Without it no backup can be read.
2. Create a private bucket (any S3-compatible storage) with a rule that deletes files after 90 days.
3. In GitHub, create the environment `backups` with the secrets `DIRECT_DATABASE_URL`,
   `BACKUP_PUBLIC_KEY`, `BACKUP_ACCESS_KEY_ID`, `BACKUP_SECRET_ACCESS_KEY` and the variables
   `BACKUP_BUCKET`, `BACKUP_ENDPOINT`. Set the repository variable `BACKUPS_ENABLED` to `true`.
4. Run it once by hand and look into the bucket. GitHub mails the repository's owner when a run fails,
   and stops schedules in a repository without activity for 60 days: look once a month.

Neon's own point-in-time restore is quicker for a mistake of the last hours. How far it reaches back
depends on the plan.

## Files: every month, and before each handover

In `backend/`, with the settings of that copy:

```bash
npm run build
npm run storage:export -- ../../chapter-files
```

It copies both buckets and, when repeated, only what is new. Keep the folder as safe as the backups:
it holds private proof files.

## Restore

1. Create a new, empty database. Never restore over the running one.
2. `gpg --output backup.dump --decrypt <file>.dump.gpg`
3. `TARGET_DATABASE_URL=... ops/restore.sh backup.dump` It refuses a database that has tables, and ends
   with the rows per table, the last migration and the time of the newest change.
4. Compare those numbers with what you expect, point the API of a test copy at the database and open a
   member, an event and a certificate check.
5. Only then change `DATABASE_URL` of the real copy.

Files: upload the exported folders again with the same names.

## Practised

| Date | What | Result |
|---|---|---|
| 2026-12-27 | Development test database: dump, encrypt, decrypt, restore into an empty database | 49 tables, the number of rows identical in every table; a second restore into it was refused |
| | Production data | To do after the first deployment, then every six months |
