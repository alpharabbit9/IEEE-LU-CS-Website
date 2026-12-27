# 0020 — Members: public and admin pages, my profile (Phases 18–19)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Public pages** `/members` and `/members/[slug]` are server-rendered and never cached: hiding a
   field must work at once (PRIV-05). Filters live in the address and work without JavaScript.
2. **Admin** pages show private fields only to holders of `member.read`; removal asks first and can be
   undone from "Removed records".
3. **My profile** (`/me`) edits only what AGENTS.md §10 allows: preferred name, photo, bio, links and
   the five privacy switches. Everything else is shown read-only.
4. **Photos** fall back to initials on a brand tint. No stock portrait is ever shown for a real person.
5. **Consequence to confirm before launch:** every member with status ACTIVE or ALUMNI is listed
   publicly by name, department and batch. This includes the imported roster.
