# 0044 — Home page redesign

Date: 2026-12-29 · Status: proposed (built from the user's feedback of 2026-12-28; not accepted yet)

The user reviewed the Home page and asked for a modern, interactive page without empty sides, generic
buttons, arrows or decorative orange marks. Where this differs from `design.md` and `prd.md`, this
record says so; the source documents themselves are unchanged.

1. **Width.** Pages use up to 1920px with gutters of 24 to 72px (`design.md` §4: 1200px, 24px). It is one
   token, so header, footer and every page stay aligned.
2. **Hero** (HOME-01, HOME-02). A plain headline and one button instead of "Building the Next Generation
   of Computing Leaders", `[Explore Chapter]` and `[Join Us]`. Behind it runs a real path search
   (`components/path-field`): no photograph, no network drawing. The line starts at the logo in the
   header, rests there and follows the pointer over the hero. On the button it closes a circuit, and "IEEE" lights up; that glow is
   the only one, asked for by the user. Without a hovering pointer the circuit closes by itself. It works
   with pointer, touch and keyboard; under reduced motion it shows the result at once.
3. **Navigation.** The current page is brighter and heavier, not underlined in orange (§9). Join Us is a
   plain link, so Home has one main button.
4. **Order.** Hero, events, about with the numbers, activities, projects, achievements, posts, team,
   partners, closing call. All ten switches of ADR 0038 still work.
5. **Numbers** (HOME-04) are one sentence without a count-up; a number that is 0 is left out. The About
   page keeps its row.
6. **Event categories** (EVT-03) are still links under the events, not a marquee (§8).
7. **Events** (HOME-05) are a schedule with one picture that follows the row, not tabs and cards.
8. **On Home** there are no icon tiles, numbered pillars, pills, arrows or scroll entrances.
9. **Type.** One new size, `type-hero`, 40 to 80px. The typeface stays General Sans.
