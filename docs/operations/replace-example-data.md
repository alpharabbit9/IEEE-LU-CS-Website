# Replace the example data with real data

While the website is being built, every page shows example records so it can be judged. Nothing in them
is real. People, companies and events are made up, addresses end in `example.org`, portraits are drawn,
and photos are free stock pictures.

## Look at it

In `backend/`, with the development database in `.env`:

```bash
npm run seed
npm run demo:load
```

Load again at any time: dates count from today, so there is always something coming up. Loading refuses
to run with `NODE_ENV=production`.

## Where each example comes from, and what replaces it

| You see | Example file in `backend/prisma/demo/` | Enter the real one under |
|---|---|---|
| Email, address, social links, copyright line | `demo-site.ts` | Dashboard → Site details |
| About page texts | `demo-about.ts` | Dashboard → About page |
| Sponsors and collaborations | `demo-partners.ts` | Dashboard → Sponsors, Collaborations |
| Members and portraits | `demo-members.ts` | Dashboard → Members; members add their own photo |
| Committee, sessions | `demo-committee.ts` | Dashboard → Executive Committee |
| Events, speakers, reports | `demo-events.ts` | Dashboard → Events |
| Registrations: open, full, coming soon, closed | `demo-registrations.ts` | The Registration tab of an event |
| Gallery albums | `demo-gallery.ts` | Dashboard → Gallery |
| Posts, projects, publications, achievements | `demo-posts.ts`, `demo-projects.ts`, `demo-publications.ts`, `demo-achievements.ts` | Written by members, approved under Submissions |
| Certificates | `demo-certificates.ts` | Dashboard → Certificates |
| History | `demo-history.ts` | Dashboard → History |
| Applications and contact messages | `demo-inbox.ts` | Sent by visitors |
| Notifications of admins | `demo-notifications.ts` | Appear by themselves |
| Impact numbers | none: always counted | Change by themselves |

The menus, categories and position titles come from the normal seed. They are real starting values, not
examples, and are edited in the dashboard.

## Remove it before production

1. `npm run demo:remove` deletes exactly the example rows: each has a fixed id beginning with
   `de300000`. Records you entered stay. Anything attached to an example by hand (a sign-up for an
   example event, a certificate for an example person) goes with it. Site details and About texts you
   have saved yourself also stay.
2. Delete `frontend/public/assets/demo/`, its rows in `docs/assets-manifest.md`, `backend/prisma/demo/`
   and the two `demo:` scripts in `backend/package.json`.
3. Open the public pages once. A section without data hides itself or says so in a sentence.

A production database is new and never had examples, so step 1 only matters where they were loaded.
