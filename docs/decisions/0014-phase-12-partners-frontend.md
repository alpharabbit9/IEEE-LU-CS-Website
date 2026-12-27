# 0014 — Phase 12: Partners frontend

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 12 — Sponsors & Collaborations, Frontend (SPO-01..04)

1. **Sidebar by section.** Department Admins see only the entries of their content sections. This
   only shapes the interface; the API checks scope on every request.
2. **Uploads through the proxy.** Multipart bodies may be 2 MB plus form overhead and take up to 30
   seconds; JSON bodies keep their small limit.
3. **Images.** `next/image` accepts only the project's own Supabase storage host. Local addresses are
   allowed only when that host is itself local.
4. **Order.** Partners move up and down among the same type and the same current/past list, the way
   the public page shows them.
5. **Saving with a logo** takes two requests. If the logo fails, the form keeps the saved partner and
   retries only the logo, so nothing is created twice.
