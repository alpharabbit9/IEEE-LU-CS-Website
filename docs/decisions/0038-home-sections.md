# 0038 — Home sections and the dashboard overview (Phase 41)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **Only what is hidden is stored** (`homepage.sections`). A section added later is visible without a
   migration, and an unset value shows everything.
2. **Ten sections can be switched off** (ADM-07). The hero and the closing call to join always stay, so
   Home can never be empty. Nothing is loaded for a hidden section.
3. **Order** follows design.md §13, with About after the numbers. It is not editable: the page is
   designed as one piece.
4. **Overview** has four widgets (applications, submissions, upcoming events, recent activity), each
   shown only to those who may open what it links to.
5. **Dashboard in the Profile menu** for everyone with an admin role. Until now no page linked to it.
