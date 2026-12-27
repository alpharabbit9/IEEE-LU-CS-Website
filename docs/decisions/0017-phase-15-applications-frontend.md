# 0017 — Phase 15: Join applications, frontend

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 15 — Join Applications, Frontend (APP-01..05; ADM-02)

1. **Join Us** is a header button for signed-out visitors from 640 px up, beside a quieter Login; on
   phones it is in the menu. It is also under More and in the footer (seeded links).
2. **The queue opens on what still needs a decision, oldest first.** Approve and Reject ask for
   confirmation; Reject needs a note.
3. **Overview** gains "Pending applications" for admins with `application.read`.
4. **No picture** on `/join`: none has been supplied, and the form does not need one.
5. The end-to-end journey reads the invitation from `E2E_INVITES_URL`, which only a local Supabase
   stand-in offers. It is skipped elsewhere.
