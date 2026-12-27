# 0036 — History timeline (Phase 39)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **Access:** the new permission `history.manage`; a Department Admin also needs the HISTORY section.
2. **Which events are major** (NC-14): only those an admin links to an entry. Committees appear by
   themselves in the year they began, once they have a page to go to.
3. **Links are foreign keys**, one nullable column per kind, with `SET NULL`. Each module says what is
   public of its own records (`*RefsService`), so the timeline cannot show what its owner hides. The
   dashboard marks such a link "Not public".
4. **An archived record** can stay linked but not be linked anew, so an old entry remains editable.
5. **The year is always that of the date**; a database check holds the two together.
6. **Never cached**, because it names achievements, which a member can hide at any time.
7. **Without scripts** the page is complete: the entrances and the filling line only add to it.
