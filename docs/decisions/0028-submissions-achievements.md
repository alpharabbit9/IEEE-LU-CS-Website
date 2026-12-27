# 0028 — Review workflow and achievements (Phase 28)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Status lives on the content and is mirrored on the submission** (RD-09); both change in one
   transaction. Returned and rejected need a note; the database checks this too.
2. **Permissions.** `submission.review` and `achievement.publish`, for all admin roles; a Department
   Admin needs the ACHIEVEMENTS section. Publishing also covers taking off the site and putting back.
   Drafts are invisible to reviewers.
3. **Adapters.** Each content type registers an adapter with the submissions module, so posts, projects
   and publications can join without a second workflow and without module cycles.
4. **Proof files** are private (bucket `private-files`). A reviewer gets a signed address for five
   minutes, and only while the submission waits for a decision.
5. **Visibility.** Members can hide each achievement; hidden ids are kept in `privacy_settings` (RD-21).
6. **Official achievements** entered by an admin are public at once and still get a submission record.
7. **Notices.** Results reach the author by email and on the website. The "type" filter of ACH-03 is
   left out, because `schema.md` defines no such field (NC-14).
