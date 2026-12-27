# 0037 — Impact numbers (Phase 40)

Date: 2026-12-27 · Status: accepted (decided under the user’s delegation of 2026-12-26)

1. **What counts** (NC-12): members with the status Active; published events; published events in the
   Workshop category; approved projects, publications and achievements. Archived records never count.
   Each module counts its own.
2. **Caching** (RD-08): the numbers stay in memory until something changes. Services that change a
   counted record call `StatisticsSignal` after their transaction. It depends on nothing, so there is
   no circle of modules. After five minutes the numbers are counted again anyway, which catches changes
   made directly in the database. The website keeps its own copy for up to a minute.
3. **The setting** `homepage.statistics` holds which numbers, their labels and order. A value can never
   be typed in. Unset, the five of HOME-04 are shown; with none chosen the section is gone.
4. **Count-up:** the server sends the final number. Only a number still below the screen counts from
   zero when it is scrolled to, so nothing flickers; with reduced motion it stays as it is.
