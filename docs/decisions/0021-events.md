# 0021 — Events: categories, publishing, public pages (Phases 20–21)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Permissions.** `event.read/create/update/publish/archive` and `event.category.manage` for all admin
   roles; a Department Admin also needs the EVENTS section, checked for the whole controller.
2. **Slug** is title plus year in chapter time, unique, and never changes (IA-01).
3. **Status** is derived from the times through an injected `Clock`, never stored. Drafts are drafts
   because `published_at` is empty.
4. **Publishing** needs a venue unless the event is online.
5. **Removing** is archiving (soft delete); a restored event comes back as a draft. A category in use is
   retired, not deleted.
6. **Speakers** are sub-resources. One that is a member links to the profile only if that is public.
7. **Every change** goes through one helper that locks the event row and audits the difference.
8. **Time zone.** Events are entered and shown in Bangladesh time (+06:00, no daylight saving), for
   every reader.
