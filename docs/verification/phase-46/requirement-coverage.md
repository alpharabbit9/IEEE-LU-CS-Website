# Requirements and where they are met

Every requirement of `prd.md`, the phases of `plan.md` that own it, and the tests that show it. Test names are
suites in `frontend/e2e/` and `backend/test/`. Made on 2026-12-27.

| ID | Requirement | Phase | Evidence |
|---|---|---|---|
| ABT-01 | Chapter introduction, IEEE CS affiliation, Leading University connection | 10 | `about` (e2e, API) |
| ABT-02 | Mission, Vision, Objectives | 10 | `about` (e2e, API) |
| ABT-03 | "What We Do" cards: Technical Workshops, Seminars, Competitions, Hackathons, Research, Publications, Community Activi… | 10 | `about` (e2e, API) |
| ABT-04 | Chapter impact statistics (same source as HOME-04) | 40 | `about` (e2e, API) |
| ABT-05 | Content editable from the admin dashboard as rich text blocks | 10 | `about` (e2e, API) |
| ACH-01 | Categories: competition win, hackathon, award, scholarship, publication, certification, conference presentation, rese… | 28 | `achievements`, `submissions` |
| ACH-02 | Fields: title, category, position/rank, issuing body, event/competition name, date, description, proof link or file,… | 28 | `achievements`, `submissions` |
| ACH-03 | /achievements filterable by year, category, member, and type | 28, 29 | `achievements`, `submissions` |
| ACH-04 | Proof files are stored privately; only admins view them during review | 28 | `achievements`, `submissions` |
| ADM-01 | The dashboard must be usable by non-technical committee members. No raw JSON, no database jargon. | 06, 07, 18 | `dashboard`, `audit`, `admin-accounts` |
| ADM-02 | Overview shows counts of pending submissions, pending applications, upcoming events, and recent activity | 05, 07, 15, 29, 41 | `dashboard`, `audit`, `admin-accounts` |
| ADM-03 | Every list view has search, filter, sort, and pagination | 06, 12, 18 | `dashboard`, `audit`, `admin-accounts` |
| ADM-04 | Navigation items render based on the logged-in user's permissions | 05 | `dashboard`, `audit`, `admin-accounts` |
| ADM-05 | Deletes are soft deletes with a restore window; hard delete is Super Admin only | 08–40 | Removing hides and can be undone; every module tests it. There is no permanent deletion, not even for Super Admins (NC-14) |
| ADM-06 | Audit log is viewable by Executive Admin and above | 07 | `dashboard`, `audit`, `admin-accounts` |
| ADM-07 | Website Settings (Super Admin only): roles and permissions, admin accounts, nav/footer links, homepage section toggle… | 08, 40, 41 | `dashboard`, `audit`, `admin-accounts` |
| ALU-01 | Admin transitions a member from Active to Alumni (single action, with a date) | 17 | `members`, `committee` |
| ALU-02 | The profile URL stays the same and stays public | 17, 19 | `members`, `committee` |
| ALU-03 | The profile shows an "Alumni" badge and the years active | 19, 27 | `members`, `committee` |
| ALU-04 | The alumni card shows photo, positions held, and sessions | 25, 27 | `members`, `committee` |
| ALU-05 | /alumni is browsable by session and by position | 25, 27 | `members`, `committee` |
| ALU-06 | An alumnus retains login and can still edit permitted profile fields unless deactivated | 04, 18 | Status is never used for access: `members` tests |
| APP-01 | /join form collects: name, email, phone, student ID, department, batch, IEEE membership number (optional), interests,… | 14, 15 | `join`, `applications` |
| APP-02 | Application states: Submitted · Under Review · Approved · Rejected | 14, 15 | `join`, `applications` |
| APP-03 | On approval, a member account is created and an invite/set-password email is sent | 04, 14, 15 | `join`, `applications` |
| APP-04 | Applicant is notified of the outcome | 14, 15 | `join`, `applications` |
| APP-05 | Rejected applications are retained for the records | 14, 15 | `join`, `applications` |
| CER-01 | A certificate is issued against a participation record or an achievement, by Executive Admin or above | 30, 31 | `certificates` |
| CER-02 | Fields: recipient, title, type (Participation / Volunteer / Organizer / Speaker / Achievement / Appreciation), relate… | 30 | `certificates` |
| CER-03 | Each certificate gets a unique, non-guessable verification code (not sequential) | 30 | `certificates` |
| CER-04 | /verify/[code] publicly shows: valid/invalid, recipient name, certificate title, type, event, issue date, issuing cha… | 30, 32 | `certificates` |
| CER-05 | /verify provides a code entry form | 30, 32 | `certificates` |
| CER-06 | Certificates carry a QR code or printed URL pointing to their verification page | 30, 32 | `certificates` |
| CER-07 | Admins can revoke a certificate; verification then returns "Revoked" with the revocation date, never a 404 | 30, 31 | `certificates` |
| CER-08 | Members download their own certificates from /me/certificates | 30, 32 | `certificates` |
| CER-09 | Bulk issuance: select an event, select participants by role, issue in one action | 30, 31 | `certificates` |
| CER-10 | Verification pages are rate-limited to prevent code enumeration | 30, 32 | `certificates` |
| CON-01 | Official email, social links, location, university details | 13 | `contact` |
| CON-02 | Contact form with spam protection; submissions stored in DB and emailed to the chapter address | 13 | `contact` |
| CON-03 | Map embed of the university location (SHOULD) | 13 | `contact` |
| DATA-01 | Nothing that represents chapter history is ever hard-deleted by a normal admin action. | 24 | schema constraints, API tests of each module |
| DATA-02 | Records that can reference either a member or an external person use a nullable `member_id` plus a text fallback. | 20–24 | Speakers, participants, authors and project members: a member or a name |
| DATA-03 | The journey timeline is a query across `positions`, `event_participations`, `achievements`, and `certificates`. It is… | 25 | schema constraints, API tests of each module |
| DATA-04 | Sessions (e.g. `2026-2027`) are a first-class value so committee pages and alumni archives can group by them. | 25 | schema constraints, API tests of each module |
| EVT-01 | Status filter: All · Upcoming · Ongoing · Completed | 20, 21 | `events`, `event-registration` |
| EVT-02 | Additional filters: Year, Category | 20, 21 | `events`, `event-registration` |
| EVT-03 | Categories: Workshop, Seminar, Competition, Hackathon, Conference, Webinar, Training, Community Activity, Social Even… | 20, 21 | `events`, `event-registration` |
| EVT-04 | Event card shows banner, title, date, status badge, View Event | 20, 21 | `events`, `event-registration` |
| EVT-05 | Status (Upcoming/Ongoing/Completed) is derived from start/end datetime, not manually set | 20, 21 | `events`, `event-registration` |
| EVT-06 | List is paginated or infinite-scrolled; filters reflect in the URL so results are shareable | 20, 21 | `events`, `event-registration` |
| EVT-07 | Banner, title, full description, date, time, location/venue or online link | 20, 21 | `events`, `event-registration` |
| EVT-08 | Speakers/guests with photo, name, designation, optional profile link | 20, 21 | `events`, `event-registration` |
| EVT-09 | Event gallery (links to the album for that event) | 20, 21 | `events`, `event-registration` |
| EVT-10 | Post-event report (rich text, optional PDF attachment) | 20, 21 | `events`, `event-registration` |
| EVT-11 | Registration block showing status: Open · Closed · Full · Coming Soon | 22, 23 | `events`, `event-registration` |
| EVT-12 | Participant list shown only if the event is marked to show it; otherwise participant count only | 24 | `events`, `event-registration` |
| EVT-13 | Registration fields: Name, Email, Student/Member ID, Department, Batch, Phone (each toggleable per event) | 22, 23 | `events`, `event-registration` |
| EVT-14 | Per-event capacity limit; status auto-flips to Full when reached | 22, 23 | `events`, `event-registration` |
| EVT-15 | Logged-in members get the form pre-filled from their profile | 22, 23 | `events`, `event-registration` |
| EVT-16 | Confirmation email on successful registration | 22, 23 | `events`, `event-registration` |
| EVT-17 | Admins can export registrations as CSV | 22, 23 | `events`, `event-registration` |
| EVT-18 | Registration ≠ participation. A registration only becomes a participation record when an admin confirms attendance. | 22, 24 | `events`, `event-registration` |
| EVT-19 | Participation roles: Participant, Volunteer, Organizer, Speaker, Mentor, Judge | 24 | `events`, `event-registration` |
| EVT-20 | Admins attach members to an event with a role, individually or in bulk | 24 | `events`, `event-registration` |
| EVT-21 | A confirmed participation record automatically appears on the member's profile and journey timeline | 24 | `events`, `event-registration` |
| EVT-22 | A participation record is the eligibility source for issuing a certificate | 24 | `events`, `event-registration` |
| EVT-23 | Non-member attendees can be recorded by name/email without a member account | 24 | `events`, `event-registration` |
| FOOT-01 | Footer links are managed from site settings, not hardcoded. | 08, 09 | `site-settings`, `app-shell` |
| FOOT-02 | IEEE and IEEE CS marks follow official IEEE branding rules. See open question Q-11. | 09 | **Open:** only the chapter’s own logo is used; Q-11 needs the advisor |
| GAL-01 | Organized by Year → Album. Albums usually map to an event but can be standalone. | 37, 38 | `gallery` |
| GAL-02 | Photos and videos (video via embed link, not self-hosted, unless Q-08 says otherwise) | 37, 38 | `gallery` |
| GAL-03 | Lightbox viewer with keyboard navigation | 38 | `gallery` |
| GAL-04 | Images served in modern formats with responsive sizes and lazy loading | 37, 38 | `gallery` |
| GAL-05 | Bulk upload with drag-and-drop for Media/Department Admins | 38 | `gallery` |
| GAL-06 | Each event detail page links to its album, and each album links back to its event | 37, 38 | `gallery` |
| HIS-01 | Visual vertical timeline by year, from chapter establishment to present | 39 | `history` |
| HIS-02 | Each year node can contain: executive committee of that session, major events, awards, publications, projects, milest… | 39 | `history` |
| HIS-03 | Year entries link to the relevant archived records rather than duplicating them | 39 | `history` |
| HIS-04 | Admins add milestone entries with title, date, description, and image | 39 | `history` |
| HIS-05 | Timeline is keyboard-navigable and readable without JavaScript animation | 39 | `history` |
| HOME-01 | Hero: chapter name, headline ("Building the Next Generation of Computing Leaders"), supporting text, [Explore Chapter… | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-02 | Hero visuals use real chapter photography plus subtle technical/network motifs. No generic stock imagery. Animation m… | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-03 | About preview with Learn More → | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-04 | Chapter impact statistics (Members, Events, Workshops, Projects, Publications) computed from the database, not hardcoded | 40, 41 | `home`, `home-sections`, `statistics` |
| HOME-05 | Recent/previous events as cards (banner, title, View Event) | 21, 41 | `home`, `home-sections`, `statistics` |
| HOME-06 | Our Team preview: current committee photo, name, position; each links to the member profile | 27, 41 | `home`, `home-sections`, `statistics` |
| HOME-07 | Recent member posts (approved only) | 34, 41 | `home`, `home-sections`, `statistics` |
| HOME-08 | Member innovations showcase, each linked to its author's profile | 35, 41 | `home`, `home-sections`, `statistics` |
| HOME-09 | Member achievements showcase (e.g. "🏆 1st Place — National Hackathon 2026 · John Doe · Digital Delta") | 29, 41 | `home`, `home-sections`, `statistics` |
| HOME-10 | Sponsors & collaborations, grouped as Industry / Community / Academic / Technical partners | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-11 | Closing call to action: [Join Us] [Explore Events] | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-12 | Footer per section 5.2 | 16, 41 | `home`, `home-sections`, `statistics` |
| HOME-13 | Statistics are cached and recomputed on a schedule or on write. The homepage must not run 10 count queries per visit. | 40, 41 | `home`, `home-sections`, `statistics` |
| HOME-14 | Every homepage section degrades gracefully when empty. A new chapter with no publications must not render a broken se… | 16, 21, 41 | `home`, `home-sections`, `statistics` |
| IA-01 | Member slugs are unique, generated from the name, and immutable once issued. On collision append a numeric suffix. Ch… | 03, 17, 19 | `members`, `events` |
| IA-02 | Event slugs include the year (e.g. `ai-ml-workshop-2026`) to keep them unique across recurring events. | 20 | `members`, `events` |
| IA-03 | Archived and alumni pages stay at their original URLs permanently. Never 404 an old record. | 27 | `members`, `events` |
| INN-01 | Fields: title, cover, summary, description, category (AI/ML, Software, Hardware, Research, Startup, Other), tech stac… | 35 | `projects` |
| INN-02 | Team members who are chapter members link to their profiles; external collaborators are plain names | 35 | `projects` |
| INN-03 | /innovations filterable by category, year, and member | 35 | `projects` |
| MEM-01 | /members lists Active members with photo, name, current position, department/batch | 17, 19, 27 | `members`, `committee` |
| MEM-02 | Search by name; filter by batch, department, position, team | 17, 19, 27 | `members`, `committee` |
| MEM-03 | Inactive members are excluded; Alumni appear in /alumni, not the main directory | 17, 19 | `members`, `committee` |
| MEM-04 | Header: photo, full name, "IEEE CS Member", current position + session, university, department | 17, 19, 27 | `members`, `committee` |
| MEM-05 | Basic info: preferred name, bio, batch, chapter joining date, IEEE membership status, IEEE CS membership status | 17, 19 | `members`, `committee` |
| MEM-06 | Social links: GitHub, LinkedIn, portfolio, others | 17, 19 | `members`, `committee` |
| MEM-07 | Member Journey: vertical timeline built from position records + participation records + achievements, ordered by date… | 25, 27 | `members`, `committee` |
| MEM-08 | Achievements section | 28, 29 | `members`, `committee` |
| MEM-09 | Certificates section (public metadata only; see PRIV-03) | 32 | `members`, `committee` |
| MEM-10 | Event participation list with role per event | 27 | `members`, `committee` |
| MEM-11 | Innovations/projects section | 35 | `members`, `committee` |
| MEM-12 | Publications section | 36 | `members`, `committee` |
| MEM-13 | Posts authored by the member | 33, 34 | `members`, `committee` |
| MEM-14 | Every section hides itself when empty rather than showing a placeholder | 19, 27 | `members`, `committee` |
| MEM-15 | A member may hold multiple positions over time, and more than one at once | 25, 26 | `members`, `committee` |
| MEM-16 | Position titles are DB rows with a display order, so committee pages sort correctly (Chair → Vice Chair → General Sec… | 25, 26 | `members`, `committee` |
| MEM-17 | Only Executive Admin and above can create, edit, or end a position. Members can never self-assign. | 25, 26 | `members`, `committee` |
| MEM-18 | Ending a position never deletes it. The record stays for history. | 25, 26 | `members`, `committee` |
| MEM-19 | Members may edit: preferred name, photo, bio, social links, skills/interests, and their privacy toggles | 17, 19 | `members`, `committee` |
| MEM-20 | Members may not edit: positions, official achievements, certificates, participation records, membership status, IEEE… | 17, 19 | `members`, `committee` |
| MEM-21 | Members submit corrections for admin-controlled fields through a request, not a direct edit | 12 (backlog) | **Not built.** Members ask through the contact page |
| NFR-01 | Responsive across mobile, tablet, desktop. Mobile is the primary traffic assumption. | 01–44 | Each page at 375, 768 and 1280 px; `accessibility` |
| NFR-02 | WCAG 2.1 AA: contrast, keyboard navigation, focus states, alt text, prefers-reduced-motion | 44 | `accessibility`: every page, light and dark. **Open:** screen-reader check by a person |
| NFR-03 | Public pages: Largest Contentful Paint under 2.5s on a mid-range phone on 4G | 44 | `docs/verification/phase-44/`, measured locally. **Open:** on the deployed site |
| NFR-04 | All public pages server-rendered or statically generated for SEO; per-page meta tags and Open Graph images | 42 | `seo` |
| NFR-05 | Passwords hashed; sessions secure and HTTP-only; CSRF protection on all mutations | 03–07 | API access tests, `auth` |
| NFR-06 | File uploads validated by type and size; images stripped of EXIF location data | 12, 18, 35 | Upload tests: real type by content, size, position data removed |
| NFR-07 | Rate limiting on login, registration, contact form, and certificate verification | 04, 13, 14, 22, 30 | API tests: login goes through Supabase’s own limits, the other forms through ours |
| NFR-08 | Automated daily database backups with a documented restore procedure | 46 | Restore practised on a test database. **Open:** switching it on needs the chapter’s storage |
| NFR-09 | Dark mode (SHOULD) | 43 | `theme` |
| NFR-10 | Design system with shared tokens and components; no ad-hoc per-page styling | 01 | `no-raw-colors`, `tokens`, `contrast` |
| NFR-11 | Sitemap.xml and robots.txt; structured data for events and articles | 42 | `seo` |
| NG-01 | Payment collection for event registration  Revisit if paid events happen | — | Not wanted in this version; nothing was built for it |
| NG-02 | Real-time chat / forum / DMs  Community feel comes from posts, not chat | — | Not wanted in this version; nothing was built for it |
| NG-03 | Mobile apps  Responsive web only | — | Not wanted in this version; nothing was built for it |
| NG-04 | Multi-chapter / multi-tenant support  Built for one chapter | — | Not wanted in this version; nothing was built for it |
| NG-05 | Automated IEEE membership API sync  Membership status is admin-entered | — | Not wanted in this version; nothing was built for it |
| NG-06 | Email newsletter engine  Use an external tool, link from site | — | Not wanted in this version; nothing was built for it |
| POST-01 | Post types: technical article, project showcase, research summary, experience, event report, opinion, learning resource | 33, 34 | `posts` |
| POST-02 | Rich text editor with images and code blocks | 33, 34 | `posts` |
| POST-03 | Cover image, tags, reading time | 33, 34 | `posts` |
| POST-04 | Post detail page with author card and related posts | 33, 34 | `posts` |
| POST-05 | Comments are out of scope for v1 unless Q-06 is resolved otherwise | 33 | `posts` |
| PRIV-01 | Public by default: name, photo, position, journey, achievements, publications, projects, contributions, professional/… | 17 | `members` (raw answers checked) |
| PRIV-02 | Private by default: email, phone, internal member ID, administrative notes, application data | 17 | `members` (raw answers checked) |
| PRIV-03 | Certificate public view shows title, type, event, issue date, and verification code. It does not expose internal issu… | 17, 32 | `members` (raw answers checked) |
| PRIV-04 | Members control visibility of: email, phone, batch, bio, social links, and individual achievements | 17, 19, 28 | `members` (raw answers checked) |
| PRIV-05 | Privacy is enforced at the API layer. A private field must never be sent to the client and hidden with CSS. | 17, 19 | `members` (raw answers checked) |
| PRIV-06 | Members can request account deactivation; profile becomes non-public but records are retained for chapter history | 12 (backlog) | **Not built** as a request form. An admin can remove the profile; the records stay |
| PUB-01 | Fields: title, authors, abstract, publication type (journal / conference / preprint / poster / thesis), venue name, d… | 36 | `publications` |
| PUB-02 | Author entries link to member profiles when the author is a chapter member; external co-authors are plain text | 36 | `publications` |
| PUB-03 | Filter by year, type, and author | 36 | `publications` |
| PUB-04 | PDF upload is gated behind an admin confirmation that redistribution is permitted | 36 | `publications` |
| PUB-05 | Citation string (IEEE format) generated and copyable | 36 | `publications` |
| ROLE-01 | Permissions are checked server-side on every request. Hiding a UI button is not access control. | 03 | `admin-accounts`, API access tests |
| ROLE-02 | Department Admin scope is stored as a list of content domains per user, not hardcoded per person. | 03 | `admin-accounts`, API access tests |
| ROLE-03 | Every destructive or publishing action writes to an audit log: who, what, when, before/after. | 03, 07 | `admin-accounts`, API access tests |
| SPO-01 | Partner types: Industry, Community, Academic, Technical | 11, 12 | `partners` |
| SPO-02 | Fields: name, logo, type, website, description, relationship period, associated events | 11, 12, 20 | `partners` |
| SPO-03 | Homepage shows a curated subset; /sponsors and /collaborations show all | 12 | `partners` |
| SPO-04 | Past partners are archived, not deleted | 11, 12 | `partners` |
| SUB-01 | States: Draft · Submitted · Under Review · Approved/Published · Returned · Rejected · Archived | 28 | `submissions`, `posts`, `projects`, `publications` |
| SUB-02 | Returned and Rejected items carry a required admin feedback note visible to the author | 28 | `submissions`, `posts`, `projects`, `publications` |
| SUB-03 | /me/submissions shows every submission with its current state and feedback | 28, 29 | `submissions`, `posts`, `projects`, `publications` |
| SUB-04 | Author is notified on every state change | 28 | `submissions`, `posts`, `projects`, `publications` |
| SUB-05 | Admins can edit before publishing; edits are logged | 28, 33 | `submissions`, `posts`, `projects`, `publications` |
| SUB-06 | Approved content shows author name, photo, and profile link | 28, 29 | `submissions`, `posts`, `projects`, `publications` |
| SUB-07 | The same review queue component serves all four content types. Do not build four separate moderation systems. | 28, 36 | `submissions`, `posts`, `projects`, `publications` |
