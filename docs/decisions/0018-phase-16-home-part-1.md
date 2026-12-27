# 0018 — Phase 16: Home page, part 1

- Status: Accepted for implementation. On 2026-12-26 the user delegated the open decisions of these
  phases ("if you have any decisions to make … take it independently"); user review pending
- Date: 2026-12-26
- Phase: 16 — Home Page, Part 1 (HOME-01, 02, 03, 10, 11, 12, 14; NC-04, NC-13)

1. **Hero without a photograph (NC-04).** The chapter has not supplied one, and a stand-in needs the
   user's approval first. The hero uses the drawn network motif alone. The photograph half of
   HOME-02 therefore stays **open**.
2. **Copy (NC-13).** The headline is from the PRD. The other lines only restate facts: the nine
   activities of ABT-03, the university, and how applications work. Pillar names are those suggested
   in design.md §13.3, three activities each. The user may replace any of it.
3. **Framer Motion** (approved stack) is used for what CSS cannot do well: the hero drawing leaning
   away from the pointer and the line above the pillars filling with the scroll. Only its small
   `domAnimation` feature set is loaded. Entrances and reveals stay CSS (ADR 0012 §4). Everything is
   still under reduced motion, and nothing loops.
4. **Partners** show the featured ones per type, or the first six while none of a type is featured.
5. **Empty or unreachable data.** No introduction: no About preview. No partners: a short message.
   API down: hero and closing call to action remain.
