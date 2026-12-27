# 0016 — Phase 14: Join applications, backend

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 14 — Join Applications, Backend (APP-01..05; NC-01)

1. **Permissions.** `application.read` and `application.review`, both for Executive and Super Admin
   (prd.md §3.4). Statuses move Submitted → Under review → Approved or Rejected, and never back.
2. **One open application per address**, enforced by a partial unique index, so it also holds for two
   submissions at the same moment. A rejected applicant may apply again; the old row stays.
3. **Create or associate.** The club roster already holds members without an account. When the
   email, student ID or IEEE number matches one such member **and the name agrees** (the sign-up
   rule of ADR 0006 §3), approval completes that record: empty fields are filled, existing ones
   kept. A doubtful match (another name, a removed member, several members) is refused with 409
   before any invitation goes out, for an admin to clear up.
4. **All or nothing.** Supabase invitation first (it yields the account id), then member, role,
   history, audit and application in one transaction. If that fails the invited account is deleted.
   Supabase answers a repeated invitation with the *same* account, so the clean-up first checks that
   no member holds it; otherwise the slower of two simultaneous approvals would delete the account of
   the faster. This also protects admin invitations (Phase 06).
5. **Emails** confirm receipt and tell the outcome. They never repeat what was typed, because anyone
   can enter any address. The rejection note is internal: not emailed, not in the audit log.
