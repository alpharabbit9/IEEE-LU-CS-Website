# 0031 — Certificates: dashboard, verification, my certificates (Phases 31–32)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

1. **Issuing for an event** is a page with four steps; nothing is saved before the last one. People are
   grouped by role, since the type depends on it.
2. **Verification is rendered on the server.** The request names the visitor to the API
   (`lib/api/visitor.ts`), or everybody would share one rate limit.
3. **The form on `/verify` is a plain HTML form** and works without scripts. It accepts dashes, spaces,
   small letters and a pasted address.
4. **The result page** uses only ink, a thin orange line and the logo (design.md §11). The status is told
   by icon and words. It is `noindex`, because it names a person.
5. **Menu.** "Verify a certificate" is in the footer under Explore; the header stays as it is.
6. **Dark mode** (Phase 43) must keep the result page in its light colours.
