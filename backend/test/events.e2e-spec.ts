import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import sharp from 'sharp';
import { seedEventCategories } from '../prisma/seed.js';
import { Clock } from '../src/common/clock.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Events API (plan.md Phase 20, ADR 0021).
const PUBLIC = '/api/v1/events';
const ADMIN = '/api/v1/admin/events';
const CATEGORIES = '/api/v1/admin/event-categories';
const NOW = new Date('2026-06-15T06:00:00.000Z');

interface Event {
  id: string;
  slug: string;
  title: string;
  speakers: { id: string; name: string; photoUrl: string | null }[];
}

describe('Events', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let workshop: string;
  let seminar: string;

  const user = async (slug: string, roles: string[], scopes: string[] = []) => {
    const created = await createTestUser(h.prisma, {
      fullName: slug,
      slug,
      roles,
      scopes,
    });
    await h.signIn(created);
    return created;
  };
  const body = (extra: object = {}) => ({
    title: 'Intro to Rust',
    categoryId: workshop,
    startAt: '2026-07-01T10:00:00+06:00',
    endAt: '2026-07-01T13:00:00+06:00',
    venue: 'Room 301',
    ...extra,
  });
  const add = async (extra: object = {}): Promise<Event> =>
    (await h.call(admin, 'post', ADMIN, body(extra)).expect(201)).body;
  const publish = (id: string) =>
    h.call(admin, 'post', `${ADMIN}/${id}/publish`);
  const addPublished = async (extra: object = {}): Promise<Event> => {
    const event = await add(extra);
    await publish(event.id).expect(200);
    return event;
  };
  const on = (day: string) => ({
    startAt: `${day}T10:00:00+06:00`,
    endAt: `${day}T12:00:00+06:00`,
  });
  const list = async (query = '') =>
    (await h.call(null, 'get', `${PUBLIC}${query}`).expect(200)).body;
  const titles = (page: { items: { title: string }[] }) =>
    page.items.map(({ title }) => title);
  const picture = () =>
    sharp({
      create: { width: 40, height: 20, channels: 3, background: '#123456' },
    })
      .png()
      .toBuffer();

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    await h.prisma.eventCategory.deleteMany();
    await seedEventCategories(h.prisma);
    const idOf = async (slug: string) =>
      (await h.prisma.eventCategory.findUniqueOrThrow({ where: { slug } })).id;
    [workshop, seminar] = [await idOf('workshop'), await idOf('seminar')];
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    jest.spyOn(h.app.get(Clock), 'now').mockReturnValue(NOW);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('drafts and publishing', () => {
    it('hides a draft from everyone until it is published', async () => {
      const { id, slug } = await add();
      expect(slug).toBe('intro-to-rust-2026');
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
      expect((await list()).total).toBe(0);

      await publish(id).expect(200);
      const { body: event } = await h
        .call(null, 'get', `${PUBLIC}/${slug}`)
        .expect(200);
      expect(event.status).toBe('UPCOMING');
      expect(Object.keys(event).sort()).toEqual([
        'albumSlug',
        'bannerUrl',
        'category',
        'description',
        'endAt',
        'isOnline',
        'onlineUrl',
        'participantCount',
        'participants',
        'partners',
        'registration',
        'reportContent',
        'reportFileUrl',
        'slug',
        'speakers',
        'startAt',
        'status',
        'summary',
        'title',
        'venue',
      ]);

      await h.call(admin, 'post', `${ADMIN}/${id}/unpublish`).expect(200);
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
    });

    it('needs a place before it can be public', async () => {
      const { id } = await add({ venue: null });
      const refused = await publish(id).expect(422);
      expect(refused.body.code).toBe('EVENT_VENUE_REQUIRED');
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { isOnline: true })
        .expect(200);
      await publish(id).expect(200);
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { isOnline: false })
        .expect(422);
    });

    it('archives out of sight and restores as a draft', async () => {
      const { id, slug } = await addPublished();
      await h.call(admin, 'delete', `${ADMIN}/${id}`).expect(204);
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { title: 'New title' })
        .expect(404);
      const { body: archived } = await h
        .call(admin, 'get', `${ADMIN}?view=archived`)
        .expect(200);
      expect(titles(archived)).toEqual(['Intro to Rust']);

      const { body: restored } = await h
        .call(admin, 'post', `${ADMIN}/${id}/restore`)
        .expect(200);
      expect(restored).toMatchObject({ publishedAt: null, deletedAt: null });
    });
  });

  describe('details', () => {
    it('gives same-titled events their own slugs and never changes one', async () => {
      const first = await add();
      const second = await add();
      const nextYear = await add(on('2027-01-05'));
      expect([first.slug, second.slug, nextYear.slug]).toEqual([
        'intro-to-rust-2026',
        'intro-to-rust-2026-2',
        'intro-to-rust-2027',
      ]);
      const { body: changed } = await h
        .call(admin, 'patch', `${ADMIN}/${first.id}`, {
          title: 'Advanced Rust',
          ...on('2028-01-05'),
        })
        .expect(200);
      expect(changed).toMatchObject({
        title: 'Advanced Rust',
        slug: 'intro-to-rust-2026',
        venue: 'Room 301',
      });
    });

    it('strips anything dangerous from the texts', async () => {
      const { slug } = await addPublished({
        description: '<p>Hello</p><script>alert(1)</script>',
        reportContent: '<p onclick="x()">It went well</p>',
      });
      const { body: event } = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(event.description).toBe('<p>Hello</p>');
      expect(event.reportContent).toBe('<p>It went well</p>');
    });

    it.each([
      ['an end before the start', { endAt: '2026-06-30T10:00:00+06:00' }],
      ['a time without an offset', { startAt: '2026-07-01T10:00:00' }],
      ['a null title', { title: null }],
      ['a javascript link', { onlineUrl: 'javascript:alert(1)' }],
      ['an unknown field', { status: 'COMPLETED' }],
      ['an unknown partner', { partnerIds: [crypto.randomUUID()] }],
      ['an unknown category', { categoryId: crypto.randomUUID() }],
    ])('refuses %s', async (_name, extra) => {
      await h.call(admin, 'post', ADMIN, body(extra)).expect(400);
      const { id } = await add();
      await h.call(admin, 'patch', `${ADMIN}/${id}`, extra).expect(400);
    });

    it('keeps the end after the start in the database too', async () => {
      const { id } = await add();
      await expect(
        h.prisma
          .$executeRaw`UPDATE events SET end_at = start_at - interval '1 second' WHERE id = ${id}::uuid`,
      ).rejects.toThrow(/events_dates_check/);
    });

    it('links partners and leaves out ones removed later', async () => {
      const partner = await h.prisma.partner.create({
        data: { name: 'Acme', slug: 'acme', type: 'INDUSTRY' },
      });
      const { id, slug } = await addPublished({ partnerIds: [partner.id] });
      const { body: event } = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(event.partners).toEqual([
        {
          slug: 'acme',
          name: 'Acme',
          type: 'INDUSTRY',
          logoUrl: null,
          website: null,
        },
      ]);
      await h.prisma.partner.update({
        where: { id: partner.id },
        data: { deletedAt: NOW },
      });
      const later = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(later.body.partners).toEqual([]);
      // The form sends every link back; one removed meanwhile must not block saving.
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { partnerIds: [partner.id] })
        .expect(200);
    });

    it('audits what changed, in words', async () => {
      const { id } = await add();
      await h.call(admin, 'patch', `${ADMIN}/${id}`, { venue: 'Room 301' });
      await h.call(admin, 'patch', `${ADMIN}/${id}`, { categoryId: seminar });
      const log = await h
        .call(admin, 'get', '/api/v1/admin/audit-logs?entityType=event')
        .expect(200);
      expect(log.body.items).toHaveLength(2);
      expect(log.body.items[0]).toMatchObject({
        action: 'UPDATE',
        subject: { name: 'Intro to Rust' },
        changes: [{ field: 'category', before: 'Workshop', after: 'Seminar' }],
      });
    });
  });

  describe('the public list', () => {
    beforeEach(async () => {
      await addPublished({ title: 'Long past', ...on('2025-02-01') });
      await addPublished({ title: 'Past', ...on('2026-02-01') });
      await addPublished({
        title: 'Now',
        categoryId: seminar,
        startAt: '2026-06-15T09:00:00+06:00',
        endAt: '2026-06-15T18:00:00+06:00',
      });
      await addPublished({ title: 'Soon', ...on('2026-06-20') });
      await addPublished({ title: 'Later', ...on('2026-09-20') });
    });

    it.each([
      ['', ['Later', 'Soon', 'Now', 'Past', 'Long past']],
      ['?status=UPCOMING', ['Soon', 'Later']],
      ['?status=ONGOING', ['Now']],
      ['?status=COMPLETED', ['Past', 'Long past']],
      ['?year=2025', ['Long past']],
      ['?category=seminar', ['Now']],
      ['?status=COMPLETED&year=2026&category=workshop', ['Past']],
      [
        '?status=&year=&category=',
        ['Later', 'Soon', 'Now', 'Past', 'Long past'],
      ],
      ['?category=nothing-like-it', []],
    ])('filters with "%s"', async (query, expected) => {
      const page = await list(query);
      expect(titles(page)).toEqual(expected);
      expect(page.total).toBe(expected.length);
    });

    it.each(['', '&status=UPCOMING'])(
      'pages without gaps or repeats%s',
      async (filter) => {
        const all = titles(await list(`?limit=50${filter}`));
        const seen: string[] = [];
        let cursor = '';
        do {
          const page = await list(`?limit=1${filter}&cursor=${cursor}`);
          seen.push(...titles(page));
          cursor = page.nextCursor ?? '';
        } while (cursor);
        expect(seen).toEqual(all);
      },
    );

    it('refuses unknown filters', async () => {
      await h.call(null, 'get', `${PUBLIC}?status=SOON`).expect(400);
      await h.call(null, 'get', `${PUBLIC}?year=abc`).expect(400);
      await h.call(null, 'get', `${PUBLIC}?cursor=abc`).expect(400);
    });

    it('offers the years and categories to filter by', async () => {
      const { body: filters } = await h
        .call(null, 'get', `${PUBLIC}/filters`)
        .expect(200);
      expect(filters.years).toEqual([2026, 2025]);
      expect(filters.categories).toHaveLength(11);
      expect(filters.categories[0]).toEqual({
        slug: 'workshop',
        name: 'Workshop',
        eventCount: 4,
      });
    });
  });

  describe('speakers and files', () => {
    it('adds, orders and removes members and guests', async () => {
      const member = await user('mina-member', ['MEMBER']);
      const { id, slug } = await addPublished();
      const speakers = `${ADMIN}/${id}/speakers`;
      await h.call(admin, 'post', speakers, {}).expect(400);
      const options = await h
        .call(admin, 'get', `${ADMIN}/member-options?search=MINA`)
        .expect(200);
      expect(options.body).toEqual([
        {
          id: member.memberId,
          fullName: 'mina-member',
          department: null,
          batch: null,
          photoUrl: null,
        },
      ]);
      await h
        .call(admin, 'post', speakers, { memberId: member.memberId })
        .expect(201);
      const { body: event } = await h
        .call(admin, 'post', speakers, {
          name: 'Dr. Guest',
          designation: 'Professor',
          profileUrl: 'https://example.org',
        })
        .expect(201);
      const guest = (event as Event).speakers[1].id;
      await h
        .call(admin, 'post', `${speakers}/${guest}/move`, { direction: 'up' })
        .expect(200);

      const shown = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(shown.body.speakers).toEqual([
        {
          name: 'Dr. Guest',
          designation: 'Professor',
          photoUrl: null,
          profileUrl: 'https://example.org',
          memberSlug: null,
        },
        {
          name: 'mina-member',
          designation: null,
          photoUrl: null,
          profileUrl: null,
          memberSlug: 'mina-member',
        },
      ]);

      await h
        .call(admin, 'post', `${speakers}/${guest}/photo`)
        .attach('file', await picture(), 'p.png')
        .expect(200);
      await h.call(admin, 'delete', `${speakers}/${guest}`).expect(200);
      expect(h.supabase.storedObjects()).toHaveLength(0);
      await h.call(admin, 'delete', `${speakers}/${guest}`).expect(404);
    });

    it('replaces the banner and leaves no old file behind', async () => {
      const { id } = await add();
      for (let time = 0; time < 2; time += 1) {
        await h
          .call(admin, 'post', `${ADMIN}/${id}/banner`)
          .attach('file', await picture(), 'b.png')
          .expect(200);
      }
      expect(h.supabase.storedObjects()).toHaveLength(1);
      const { body: event } = await h
        .call(admin, 'delete', `${ADMIN}/${id}/banner`)
        .expect(200);
      expect(event.bannerUrl).toBeNull();
      expect(h.supabase.storedObjects()).toHaveLength(0);
    });

    it('takes a PDF report only when it is a PDF', async () => {
      const { id } = await add();
      const send = (file: Buffer) =>
        h
          .call(admin, 'post', `${ADMIN}/${id}/report-file`)
          .attach('file', file, {
            filename: 'report.pdf',
            contentType: 'application/pdf',
          });
      const refused = await send(Buffer.from('<html>%%EOF')).expect(400);
      expect(refused.body.code).toBe('UNSUPPORTED_DOCUMENT');
      const { body: event } = await send(
        Buffer.from('%PDF-1.7\nhello\n%%EOF\n'),
      ).expect(200);
      expect(event.reportFileUrl).toMatch(/\/events\/[0-9a-f-]{36}\.pdf$/);
    });
  });

  describe('categories', () => {
    it('are added, renamed, ordered and retired', async () => {
      await h.call(admin, 'post', CATEGORIES, { name: 'workshop' }).expect(409);
      const { body: added } = await h
        .call(admin, 'post', CATEGORIES, { name: 'Study Tour' })
        .expect(201);
      const { body: order } = await h
        .call(admin, 'post', `${CATEGORIES}/${added.id}/move`, {
          direction: 'up',
        })
        .expect(200);
      expect(order.at(-2).name).toBe('Study Tour');

      const event = await addPublished();
      await h
        .call(admin, 'patch', `${CATEGORIES}/${workshop}`, {
          name: 'Hands-on Workshop',
          isActive: false,
        })
        .expect(200);
      const { body: shown } = await h.call(
        null,
        'get',
        `${PUBLIC}/${event.slug}`,
      );
      expect(shown.category).toEqual({
        slug: 'workshop',
        name: 'Hands-on Workshop',
      });
      await h.call(admin, 'post', ADMIN, body()).expect(400);
      // An event keeps its retired category when something else is edited.
      await h
        .call(admin, 'patch', `${ADMIN}/${event.id}`, {
          title: 'Rust again',
          categoryId: workshop,
        })
        .expect(200);
    });
  });

  describe('access', () => {
    it('lets a Department Admin in only with the Events section', async () => {
      const events = await user('dora', ['DEPARTMENT_ADMIN'], ['EVENTS']);
      const gallery = await user('gina', ['DEPARTMENT_ADMIN'], ['GALLERY']);
      const member = await user('mel', ['MEMBER']);
      const { id } = await add();
      await h.call(events, 'post', ADMIN, body()).expect(201);
      const attempts = [
        ['get', ADMIN],
        ['post', ADMIN],
        ['patch', `${ADMIN}/${id}`],
        ['post', `${ADMIN}/${id}/publish`],
        ['delete', `${ADMIN}/${id}`],
        ['post', `${ADMIN}/${id}/banner`],
        ['post', CATEGORIES],
      ] as const;
      for (const [method, path] of attempts) {
        const denied = await h.call(gallery, method, path).expect(403);
        expect(denied.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
        await h.call(member, method, path).expect(403);
        await h.call(null, method, path).expect(401);
      }
    });
  });
});
