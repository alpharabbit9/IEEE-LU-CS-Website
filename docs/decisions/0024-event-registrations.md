# 0024 — Event registration (Phases 22–23)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Statuses** are REGISTERED and CANCELLED (schema.md). Nobody can cancel yet: the documents define
   no such flow. Admins can lower or raise the capacity.
2. **Capacity.** Empty means unlimited. The last place is given under a lock on the event row, so two
   people can never both get it (`EVENT_CAPACITY_REACHED`).
3. **Fields.** Name and email always; the others are switched per event. A value sent for a field that
   is switched off is dropped, not stored.
4. **One registration** per email address and per member.
5. **Rate limit** of its own: 40 in 10 minutes per address, because a whole class shares the campus
   network. The confirmation email repeats nothing the visitor typed.
6. **Reading** sign-ups needs its own permission (`event.registration.read`): they are personal data.
   CSV cells that a spreadsheet would run as a formula are defused.
