# 0022 — Example data for development (user request of 2026-12-26)

Date: 2026-12-27 · Status: accepted (decided under the user's delegation of 2026-12-26)

The user asked for example people, partners, events and pictures on every page until production.

1. **Separate from the seed.** `prisma/seed.ts` never creates people. `npm run demo:load` and
   `npm run demo:remove` (in `backend`) add and remove the examples.
2. **Fixed ids** (`de300000-…`) mark every example row, so removal touches exactly these rows, plus
   whatever was added to them by hand. Real records are never matched.
3. **Loading refuses to run** with `NODE_ENV=production`.
4. **Pictures** are in `frontend/public/assets/demo/` and listed as `stand-in` in the asset manifest:
   photographs from Lorem Picsum (Unsplash licence), drawn portraits from DiceBear "Notionists" (CC0)
   and logos drawn for this project. No picture shows a person who is presented as a member.
5. **Verification codes** of example certificates are fixed (`DEM0…`), so they can be written down in
   review checklists. Real ones are random.
6. **Before production:** run `demo:remove`, delete the folder, delete `prisma/demo/`.
