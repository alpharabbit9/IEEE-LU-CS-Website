import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import sharp from 'sharp';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Partners API and logo storage (plan.md Phase 11, ADR 0013), with storage on the local fake.
const PUBLIC = '/api/v1/partners';
const ADMIN = '/api/v1/admin/partners';

interface Partner {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
}

describe('Partners', () => {
  let h: AdminHarness;
  let admin: TestUser;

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
  const add = async (body: object = {}): Promise<Partner> => {
    const response = await h
      .call(admin, 'post', ADMIN, { name: 'Acme', type: 'INDUSTRY', ...body })
      .expect(201);
    return response.body;
  };
  const publicList = async (group: string) =>
    (await h.call(null, 'get', `${PUBLIC}?group=${group}`).expect(200)).body;
  const names = (rows: { name: string }[]) => rows.map(({ name }) => name);
  const png = () =>
    sharp({
      create: { width: 60, height: 30, channels: 4, background: '#123456' },
    })
      .png()
      .toBuffer();
  const upload = (
    as: TestUser | null,
    id: string,
    file: Buffer,
    filename = 'logo.png',
    contentType = 'image/png',
  ) =>
    h
      .call(as, 'post', `${ADMIN}/${id}/logo`)
      .attach('file', file, { filename, contentType });

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('public list', () => {
    it('groups current partners by type and lists past ones apart', async () => {
      await add({ name: 'Uni', type: 'ACADEMIC' });
      await add({ name: 'Club', type: 'COMMUNITY' });
      await add({ name: 'Old Club', type: 'COMMUNITY', endDate: '2020-01-01' });
      await add({ name: 'Older', type: 'TECHNICAL', endDate: '2019-01-01' });
      await add({ name: 'Sponsor' });

      const body = await publicList('collaborations');
      expect(
        body.current.map((g: { type: string; partners: Partner[] }) => [
          g.type,
          names(g.partners),
        ]),
      ).toEqual([
        ['COMMUNITY', ['Club']],
        ['ACADEMIC', ['Uni']],
      ]);
      expect(names(body.past)).toEqual(['Old Club', 'Older']);
      expect((await publicList('sponsors')).current).toHaveLength(1);
    });

    it('exposes only the documented fields', async () => {
      await add({ website: 'https://acme.example', isFeatured: true });
      const { current } = await publicList('sponsors');
      expect(Object.keys(current[0].partners[0]).sort()).toEqual([
        'description',
        'endDate',
        'isFeatured',
        'logoUrl',
        'name',
        'slug',
        'startDate',
        'type',
        'website',
      ]);
    });

    it('needs a known group', async () => {
      await h.call(null, 'get', PUBLIC).expect(400);
      await h.call(null, 'get', `${PUBLIC}?group=x`).expect(400);
    });
  });

  describe('changes', () => {
    it('gives same-named partners their own slugs, also after a removal', async () => {
      const first = await add({ name: 'Café Ltd.' });
      await h.call(admin, 'delete', `${ADMIN}/${first.id}`).expect(204);
      const second = await add({ name: 'Cafe Ltd' });
      expect([first.slug, second.slug]).toEqual(['cafe-ltd', 'cafe-ltd-2']);
    });

    it('changes only the fields sent, keeps the slug, and audits readably', async () => {
      const { id, slug } = await add({ website: 'https://acme.example' });
      const { body } = await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { name: 'Acme Labs' })
        .expect(200);
      expect(body).toMatchObject({
        name: 'Acme Labs',
        slug,
        website: 'https://acme.example',
      });

      const superAdmin = await user('sam', ['MEMBER', 'SUPER_ADMIN']);
      const log = await h
        .call(superAdmin, 'get', '/api/v1/admin/audit-logs?entityType=partner')
        .expect(200);
      expect(log.body.items[0]).toMatchObject({
        action: 'UPDATE',
        subject: { name: 'Acme Labs' },
        changes: [{ field: 'name', before: 'Acme', after: 'Acme Labs' }],
      });
    });

    it('writes no audit entry when nothing changed', async () => {
      const { id } = await add();
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { name: 'Acme' })
        .expect(200);
      expect(await h.prisma.auditLog.count({ where: { entityId: id } })).toBe(
        1,
      );
    });

    it.each([
      ['a blank name', { name: ' ' }],
      ['an unknown type', { type: 'OTHER' }],
      ['a javascript address', { website: 'javascript:alert(1)' }],
      ['an address without a scheme', { website: 'acme.example' }],
      ['a date that does not exist', { startDate: '2026-02-30' }],
      [
        'an end before the start',
        { startDate: '2026-02-02', endDate: '2026-02-01' },
      ],
      ['a client-chosen logo', { logoUrl: 'https://evil.example/x.png' }],
    ])('refuses %s with 400', async (_label, change) => {
      const { body } = await h
        .call(admin, 'post', ADMIN, {
          name: 'Acme',
          type: 'INDUSTRY',
          ...change,
        })
        .expect(400);
      expect(body.code).toBe('VALIDATION_ERROR');
    });

    it('archives to Past and brings back with a cleared end date', async () => {
      const { id } = await add();
      const { body } = await h
        .call(admin, 'post', `${ADMIN}/${id}/archive`, {})
        .expect(200);
      expect(body.isPast).toBe(true);
      expect(names((await publicList('sponsors')).past)).toEqual(['Acme']);
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { endDate: null })
        .expect(200);
      expect((await publicList('sponsors')).past).toEqual([]);
    });

    it('removes without destroying, then restores; both audited', async () => {
      const { id } = await add();
      await h.call(admin, 'delete', `${ADMIN}/${id}`).expect(204);
      expect(await publicList('sponsors')).toMatchObject({
        current: [],
        past: [],
      });
      expect(await h.prisma.partner.count({ where: { id } })).toBe(1);
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { name: 'No' })
        .expect(404);

      await h.call(admin, 'post', `${ADMIN}/${id}/restore`).expect(200);
      expect((await publicList('sponsors')).current).toHaveLength(1);
      const actions = await h.prisma.auditLog.findMany({
        where: { entityId: id },
        orderBy: { createdAt: 'asc' },
        select: { action: true },
      });
      expect(actions.map(({ action }) => action)).toEqual([
        'CREATE',
        'DELETE',
        'RESTORE',
      ]);
    });

    it('moves among current partners of one type, skipping past ones', async () => {
      const a = await add({ name: 'Aa' });
      await add({ name: 'Old', endDate: '2020-01-01' });
      const b = await add({ name: 'Bb' });
      const order = async () =>
        names((await publicList('sponsors')).current[0].partners);
      expect(await order()).toEqual(['Aa', 'Bb']);
      await h
        .call(admin, 'post', `${ADMIN}/${b.id}/move`, { direction: 'up' })
        .expect(200);
      expect(await order()).toEqual(['Bb', 'Aa']);
      // Already last: nothing happens.
      await h
        .call(admin, 'post', `${ADMIN}/${a.id}/move`, { direction: 'down' })
        .expect(200);
      expect(await order()).toEqual(['Bb', 'Aa']);
    });

    it('answers 404 for an unknown partner and 400 for a malformed id', async () => {
      const id = '00000000-0000-4000-8000-000000000000';
      await h.call(admin, 'delete', `${ADMIN}/${id}`).expect(404);
      await h.call(admin, 'delete', `${ADMIN}/abc`).expect(400);
    });
  });

  it('lists with search, type, status, sort and pages', async () => {
    await add({ name: 'Beta' });
    await add({ name: 'Alpha', type: 'ACADEMIC' });
    await add({ name: 'Alpine', endDate: '2020-01-01' });
    const { id } = await add({ name: 'Gone' });
    await h.call(admin, 'delete', `${ADMIN}/${id}`).expect(204);

    const list = async (query: string) =>
      (await h.call(admin, 'get', `${ADMIN}?${query}`).expect(200)).body;
    expect(names((await list('sort=name')).items)).toEqual([
      'Alpha',
      'Alpine',
      'Beta',
    ]);
    expect(names((await list('search=ALP&sort=name')).items)).toEqual([
      'Alpha',
      'Alpine',
    ]);
    expect(names((await list('type=ACADEMIC')).items)).toEqual(['Alpha']);
    expect(names((await list('group=sponsors&status=current')).items)).toEqual([
      'Beta',
    ]);
    expect(names((await list('status=past')).items)).toEqual(['Alpine']);
    expect(names((await list('status=removed')).items)).toEqual(['Gone']);
    expect(await list('sort=name&page=2&pageSize=2')).toMatchObject({
      total: 3,
      page: 2,
      items: [{ name: 'Beta' }],
    });
  });

  describe('access', () => {
    it('refuses visitors with 401 and plain members with 403', async () => {
      await h.call(null, 'get', ADMIN).expect(401);
      const member = await user('mia', ['MEMBER']);
      const { body } = await h.call(member, 'get', ADMIN).expect(403);
      expect(body.code).toBe('INSUFFICIENT_PERMISSION');
    });

    it('holds a Department Admin to their own section', async () => {
      const sponsor = await add();
      const club = await add({ name: 'Club', type: 'COMMUNITY' });
      const dana = await user(
        'dana',
        ['MEMBER', 'DEPARTMENT_ADMIN'],
        ['SPONSORS'],
      );

      const { body } = await h.call(dana, 'get', ADMIN).expect(200);
      expect(names(body.items)).toEqual(['Acme']);
      await h
        .call(dana, 'patch', `${ADMIN}/${sponsor.id}`, { name: 'Acme 2' })
        .expect(200);

      const refused = [
        await h.call(dana, 'get', `${ADMIN}?group=collaborations`),
        await h.call(dana, 'post', ADMIN, { name: 'New', type: 'ACADEMIC' }),
        await h.call(dana, 'patch', `${ADMIN}/${club.id}`, { name: 'Xx' }),
        // Moving a sponsor into the other section needs that section too.
        await h.call(dana, 'patch', `${ADMIN}/${sponsor.id}`, {
          type: 'COMMUNITY',
        }),
        await h.call(dana, 'post', `${ADMIN}/${club.id}/archive`, {}),
        await h.call(dana, 'post', `${ADMIN}/${club.id}/move`, {
          direction: 'up',
        }),
        await h.call(dana, 'delete', `${ADMIN}/${club.id}`),
        await upload(dana, club.id, await png()),
      ];
      for (const response of refused) {
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
      }
      expect(h.supabase.storedObjects()).toEqual([]);
      expect(
        await h.prisma.partner.findUnique({ where: { id: club.id } }),
      ).toMatchObject({ name: 'Club', deletedAt: null, endDate: null });
    });
  });

  describe('logo', () => {
    it('stores a cleaned picture under a server-chosen path', async () => {
      const { id } = await add();
      const { body } = await upload(
        admin,
        id,
        await png(),
        '../../etc/passwd.png',
      ).expect(200);

      const [object] = h.supabase.storedObjects();
      expect(object.key).toMatch(
        /^public-assets\/partners\/[0-9a-f-]{36}\.png$/,
      );
      expect(object.contentType).toBe('image/png');
      expect(body.logoUrl).toBe(
        `${h.supabase.origin}/storage/v1/object/public/${object.key}`,
      );
      expect(
        (await publicList('sponsors')).current[0].partners[0].logoUrl,
      ).toBe(body.logoUrl);
    });

    it('deletes the old file after a replacement and after removal', async () => {
      const { id } = await add();
      await upload(admin, id, await png()).expect(200);
      const [first] = h.supabase.storedObjects();
      await upload(admin, id, await png()).expect(200);
      expect(h.supabase.storedObjects()).toHaveLength(1);
      expect(h.supabase.removedObjects()).toEqual([
        first.key.replace('public-assets/', ''),
      ]);
      const { body } = await h
        .call(admin, 'delete', `${ADMIN}/${id}/logo`)
        .expect(200);
      expect(body.logoUrl).toBeNull();
      expect(h.supabase.storedObjects()).toEqual([]);
    });

    it('trusts the bytes, not the name or the declared type', async () => {
      const { id } = await add();
      const { body } = await upload(
        admin,
        id,
        Buffer.from('<svg onload="alert(1)"/>'),
      ).expect(400);
      expect(body.code).toBe('UNSUPPORTED_IMAGE');
      expect(h.supabase.storedObjects()).toEqual([]);
    });

    it('refuses a file over 2 MB with 413 and a missing file with 400', async () => {
      const { id } = await add();
      const { body } = await upload(
        admin,
        id,
        Buffer.concat([await png(), Buffer.alloc(2 * 1024 * 1024)]),
      ).expect(413);
      expect(body.code).toBe('PAYLOAD_TOO_LARGE');
      await h.call(admin, 'post', `${ADMIN}/${id}/logo`).expect(400);
    });

    it('changes nothing when storage is down', async () => {
      const { id } = await add();
      h.supabase.failStorage(true);
      const { body } = await upload(admin, id, await png()).expect(503);
      expect(body.code).toBe('STORAGE_UNAVAILABLE');
      expect(
        await h.prisma.partner.findUnique({ where: { id } }),
      ).toMatchObject({ logoUrl: null });
    });

    it('uploads nothing for an unknown partner', async () => {
      const id = '00000000-0000-4000-8000-000000000000';
      await upload(admin, id, await png()).expect(404);
      expect(h.supabase.storedObjects()).toEqual([]);
    });
  });
});
