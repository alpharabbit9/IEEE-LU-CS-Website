# 0019 — Members: directory, administration, self-service (Phase 17)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Permissions.** `member.read`, `member.update` (details, photo) and `member.manage` (create,
   status, remove, restore), all for Executive and Super Admin (prd.md §3.4).
2. **Migration number.** `0007_members_core`; `0006` was used by applications.
3. **Privacy (PRIV-02, PRIV-04).** Five switches in `privacy_settings`: email and phone default to
   hidden; batch, bio and links default to shown. The batch filter and the list of batches skip
   members who hide their batch, or the filter would reveal it. Hidden values come back as `null`,
   the same as empty ones. Member responses are `no-store`, so hiding something works at once.
4. **Sign-in email.** An admin cannot change the email of a member with an account
   (`MEMBER_EMAIL_LINKED`): it would no longer match the one they sign in with.
5. **Removal.** A member holding an admin role cannot be removed (`MEMBER_HAS_ADMIN_ROLE`). Removal
   ends access, and managing admins is the Super Admin's task; this also protects the last one.
6. **Alumni.** Need a date that is not in the future or before joining. Leaving ALUMNI clears
   `alumni_since`; the history table keeps the past.
7. **Audit.** Admin edits are audited with changed fields only. Private fields are named in
   `privateDetails`, without values. A member's own profile edits are not audited.
8. **Photos** go to `public-assets/members/` instead of a separate `member-photos` bucket
   (plan.md): ADR 0013 §3 settled on one public bucket. Admins can set photos too, because alumni
   without an account could otherwise never have one.
9. **Directory order** is alphabetical with a `(full_name, id)` cursor. Search uses `pg_trgm`.
10. **NC-14 defaults.** Skills/interests, member merge, correction requests (MEM-21) and
    deactivation requests (PRIV-06) are not built; `schema.md` does not define them.
