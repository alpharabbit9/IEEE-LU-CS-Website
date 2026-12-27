# 0023 — Events: pages and dashboard (Phase 21)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. `/events` keeps its filters in the address. The list is cached and refreshed on every save; the page
   of one event is not cached, because it names people who may hide their profile.
2. The editor is one page with tabs (details, speakers, registration, participants, report), so each part
   saves on its own and a mistake in one never blocks another.
3. The description uses the same rich-text editor and sanitizer as the About page.
4. Uploads through the website's proxy may be up to 10 MB; everything else stays at 1 MB.
