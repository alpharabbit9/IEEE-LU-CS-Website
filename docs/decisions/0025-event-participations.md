# 0025 — Who took part (Phase 24)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **A registration becomes a participation only when an admin confirms it** (EVT-18).
2. **Wrong confirmations** are soft-deleted with an audit entry, so history stays explainable.
3. **A person is a member or a named guest**, never both; the database checks this. A sign-up whose
   email belongs to a member counts for that member.
4. **Adding by hand** is all or nothing. Confirming sign-ups can be repeated safely.
5. **The public list** names only members with a public profile; the count includes everyone. It is off
   until an admin switches it on for the event.
6. One permission, `event.participation.manage`, with the EVENTS section.
