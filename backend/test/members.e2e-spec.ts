import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import sharp from 'sharp';
import type { Prisma } from '../src/generated/prisma/client.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// The public directory and self-service (plan.md Phase 17, ADR 0019).
const PUBLIC = '/api/v1/members';
const ME = '/api/v1/me/profile';

describe('Members: public and self-service', () => {
  let h: AdminHarness;

  const member = async (
    slug: string,
    data: Prisma.MemberUncheckedUpdateInput = {},
    options: { membershipStatus?: string; deleted?: boolean } = {},
  ): Promise<TestUser> => {
    const user = await createTestUser(h.prisma, {
      fullName: slug,
      slug,
      roles: ['MEMBER'],
      email: `${slug}@private.example`,
      phone: `+880-${slug}`,
      studentId: `SID-${slug}`,
      ieeeId: `ieee-${slug}`,
      ...options,
    });
    await h.prisma.member.update({ where: { id: user.memberId }, data });
    await h.signIn(user);
    return user;
  };
  const list = async (query = '') =>
    (await h.call(null, 'get', `${PUBLIC}${query}`).expect(200)).body;
  const slugs = async (query = ''): Promise<string[]> =>
    (await list(query)).items.map(({ slug }: { slug: string }) => slug);

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(() => resetAdminHarness(h));
  afterAll(() => stopAdminHarness(h));

  describe('directory', () => {
    it('lists active members only, by name, without private fields', async () => {
      await member('zoe', { batch: '55', section: 'C' });
      await member('ada');
      await member('old', {}, { membershipStatus: 'ALUMNI' });
      await member('gone', {}, { membershipStatus: 'INACTIVE' });
      await member('removed', {}, { deleted: true });

      const response = await h.call(null, 'get', PUBLIC).expect(200);
      expect(response.body.items.map((m: { slug: string }) => m.slug)).toEqual([
        'ada',
        'zoe',
      ]);
      expect(Object.keys(response.body.items[0]).sort()).toEqual([
        'batch',
        'department',
        'fullName',
        'photoUrl',
        'positions',
        'preferredName',
        'slug',
      ]);
      expect(response.text).not.toMatch(/private\.example|\+880|SID-|ieee-/);
      expect(response.headers['cache-control']).toBe('no-store');
    });

    it('pages without gaps or repeats, also when names are the same', async () => {
      for (const n of [1, 2, 3, 4, 5])
        await member(`m${n}`, { fullName: n < 4 ? 'Same Name' : `Z${n}` });
      const seen: string[] = [];
      let cursor: string | null = '';
      while (cursor !== null) {
        const page = await list(`?limit=2${cursor && `&cursor=${cursor}`}`);
        expect(page.total).toBe(5);
        seen.push(...page.items.map(({ slug }: { slug: string }) => slug));
        cursor = page.nextCursor;
      }
      expect(seen).toHaveLength(5);
      expect(new Set(seen).size).toBe(5);
      await h.call(null, 'get', `${PUBLIC}?cursor=nonsense`).expect(400);
    });

    it('finds parts of names and forgives a typing mistake', async () => {
      await member('r', { fullName: 'Tanvir Rahman' });
      await member('k', { fullName: 'Kamal Hossain', preferredName: 'Kay' });
      expect(await slugs('?search=anvi')).toEqual(['r']);
      expect(await slugs('?search=Rahmn')).toEqual(['r']);
      expect(await slugs('?search=kay')).toEqual(['k']);
      expect(await slugs('?search=%25')).toEqual([]);
    });

    it('never reveals a hidden batch, not even through the filter', async () => {
      await member('open', { batch: '54', department: 'CSE' });
      await member('shy', {
        batch: '54',
        department: 'EEE',
        privacySettings: { batch: false },
      });
      await member('nine', { batch: '9', department: 'CSE' });
      expect(await slugs('?batch=54')).toEqual(['open']);
      expect(await slugs('?department=EEE&batch=')).toEqual(['shy']);
      const { items } = await list('?department=EEE');
      expect(items[0].batch).toBeNull();
      const { body } = await h
        .call(null, 'get', `${PUBLIC}/directory/filters`)
        .expect(200);
      expect(body).toEqual({
        departments: ['CSE', 'EEE'],
        batches: ['9', '54'],
        positions: [],
        teams: [],
      });
    });
  });

  describe('profile', () => {
    it('hides email and phone until the member shows them', async () => {
      const ada = await member('ada', { bio: 'Hi', section: 'Secret-C' });
      const before = await h.call(null, 'get', `${PUBLIC}/ada`).expect(200);
      expect(before.text).not.toMatch(
        /private\.example|\+880|SID-|ieee-ada|Secret-C/,
      );
      expect(before.text).not.toContain(ada.memberId);
      expect(before.body).toMatchObject({ email: null, phone: null });

      await h
        .call(ada, 'patch', ME, {
          privacy: { email: true, bio: false, links: false },
          links: [{ type: 'GITHUB', url: 'https://github.com/ada' }],
        })
        .expect(200);
      const after = await h.call(null, 'get', `${PUBLIC}/ada`).expect(200);
      expect(after.body).toMatchObject({
        email: 'ada@private.example',
        phone: null,
        bio: null,
        links: [],
      });
      expect(after.text).not.toContain('github.com');
    });

    it('keeps alumni reachable and hides inactive and removed members', async () => {
      await member('al', {}, { membershipStatus: 'ALUMNI' });
      await member('in', {}, { membershipStatus: 'INACTIVE' });
      await member('de', {}, { deleted: true });
      const { body } = await h.call(null, 'get', `${PUBLIC}/al`).expect(200);
      expect(body.membershipStatus).toBe('ALUMNI');
      for (const slug of ['in', 'de', 'nobody'])
        await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
    });
  });

  describe('my profile', () => {
    it('needs a signed-in member', async () => {
      await h.call(null, 'get', ME).expect(401);
      await h.call(null, 'patch', ME, { bio: 'x' }).expect(401);
    });

    it('saves what is sent and keeps the rest', async () => {
      const ada = await member('ada');
      await h
        .call(ada, 'patch', ME, {
          preferredName: ' Ada ',
          bio: 'Hello',
          links: [
            { type: 'LINKEDIN', url: 'https://linkedin.com/in/ada' },
            { type: 'GITHUB', url: 'https://github.com/ada' },
          ],
          privacy: { phone: true },
        })
        .expect(200);
      const { body } = await h
        .call(ada, 'patch', ME, { bio: '', privacy: { batch: false } })
        .expect(200);
      expect(body).toMatchObject({
        preferredName: 'Ada',
        bio: null,
        privacy: { phone: true, batch: false, email: false },
        email: 'ada@private.example',
        hasPublicProfile: true,
      });
      expect(body.links.map(({ type }: { type: string }) => type)).toEqual([
        'LINKEDIN',
        'GITHUB',
      ]);
    });

    it.each([
      ['fullName', { fullName: 'Boss' }],
      ['slug', { slug: 'boss' }],
      ['email', { email: 'new@x.example' }],
      ['membershipStatus', { membershipStatus: 'ALUMNI' }],
      ['ieeeMembershipStatus', { ieeeMembershipStatus: 'Fellow' }],
      ['photoUrl', { photoUrl: 'https://evil.example/x.png' }],
      ['an unknown switch', { privacy: { studentId: true } }],
      ['a script link', { links: [{ type: 'X', url: 'javascript:alert(1)' }] }],
      [
        'nine links',
        { links: Array(9).fill({ type: 'X', url: 'https://x.com' }) },
      ],
      ['a long bio', { bio: 'x'.repeat(1001) }],
    ])('refuses %s with 400 (MEM-20)', async (_label, body) => {
      const ada = await member('ada');
      await h.call(ada, 'patch', ME, body).expect(400);
    });

    it('stores a clean photo, replaces and removes it', async () => {
      const ada = await member('ada');
      const png = await sharp({
        create: { width: 50, height: 50, channels: 3, background: '#123456' },
      })
        .png()
        .toBuffer();
      const upload = (file: Buffer) =>
        h.call(ada, 'post', `${ME}/photo`).attach('file', file, 'me.png');
      const first = (await upload(png).expect(200)).body.photoUrl;
      expect(first).toMatch(/\/members\/[0-9a-f-]{36}\./);
      const second = (await upload(png).expect(200)).body.photoUrl;
      expect(second).not.toBe(first);
      const { body } = await upload(Buffer.from('<svg/>')).expect(400);
      expect(body.code).toBe('UNSUPPORTED_IMAGE');
      const removed = await h.call(ada, 'delete', `${ME}/photo`).expect(200);
      expect(removed.body.photoUrl).toBeNull();
    });
  });
});
