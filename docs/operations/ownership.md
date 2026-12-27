# Who owns what

Every account belongs to the chapter, not to a student: register it with a chapter address and give it
**two** owners, one of whom stays next year (Architecture.md §87). Fill this in before production and at
every handover. Never write a password or key here.

| What | Provider | Registered with | Owner 1 | Owner 2 | Renewal or plan |
|---|---|---|---|---|---|
| Domain | *open* | | | | |
| Code | GitHub | | | | |
| Website host | *open* (Vercel planned) | | | | |
| API host | *open* | | | | |
| Database | Neon | | | | |
| Sign-in and files | Supabase | | | | |
| Email | Resend | | | | |
| Error reports | Sentry | | | | |
| Backup storage | *open* | | | | |
| Backup private key | two people, offline | — | | | |
| Shared password safe | *open* | | | | |

## Handover

- [ ] The new owners can sign in to every account above; the old ones are removed.
- [ ] The new Super Admin has access, then the old role is removed (Admin accounts). The last Super
      Admin cannot be removed, so add first.
- [ ] Secrets the old team knew are changed: [secret-rotation.md](secret-rotation.md).
- [ ] The backup key was passed on and a restore practised together.
- [ ] The committee handover in the [admin guide](admin-guide.md) is done.
