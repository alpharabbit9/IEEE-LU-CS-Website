import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { PublicReadCache } from '../src/settings/public-read-cache.js';
import { HomeSectionsService } from '../src/settings/home/home-sections.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Section switches of Home (plan.md Phase 41, ADR 0038).
const PUBLIC = '/api/v1/home/sections';
const ADMIN = '/api/v1/admin/settings/home-sections';
const KEY = 'homepage.sections';

describe('Home sections', () => {
  let h: AdminHarness;
  let superAdmin: TestUser;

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

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    (
      h.app.get(HomeSectionsService) as unknown as {
        publicCache: PublicReadCache<unknown>;
      }
    ).publicCache.invalidate();
    superAdmin = await user('sam-super', ['MEMBER', 'SUPER_ADMIN']);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('shows all ten sections before anyone changes them', async () => {
    const { body, headers } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body).toEqual({ hidden: [] });
    expect(headers['cache-control']).toContain('public');
    const admin = await h.call(superAdmin, 'get', ADMIN).expect(200);
    expect(admin.body.sections).toHaveLength(10);
    expect(
      admin.body.sections.every((one: { isVisible: boolean }) => one.isVisible),
    ).toBe(true);
  });

  it('hides a section at once, with one audit row, and none for no change', async () => {
    await h.call(null, 'get', PUBLIC).expect(200); // warm the cache
    const hidden = ['TEAM', 'POSTS'];
    await h.call(superAdmin, 'put', ADMIN, { hidden }).expect(200);
    await h.call(superAdmin, 'put', ADMIN, { hidden }).expect(200);

    const { body } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body).toEqual({ hidden: ['POSTS', 'TEAM'] });
    const audit = await h.prisma.auditLog.findMany({
      where: { entityId: KEY },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      actorUserId: superAdmin.userId,
      beforeData: { hidden: 'None' },
      afterData: { hidden: 'Recent posts, Our team' },
    });
  });

  it('ignores what it does not know in a stored row', async () => {
    await h.prisma.siteSetting.create({
      data: { key: KEY, value: { hidden: ['TEAM', 'OLD_ONE', 3] } },
    });
    const { body } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body).toEqual({ hidden: ['TEAM'] });
  });

  it.each([
    ['an unknown section', { hidden: ['HERO'] }],
    ['a section twice', { hidden: ['TEAM', 'TEAM'] }],
    ['no list', {}],
  ])('refuses %s', async (_, body) => {
    await h.call(superAdmin, 'put', ADMIN, body).expect(400);
  });

  it('is for Super Admins only', async () => {
    const executive = await user('eve-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    await h.call(null, 'get', ADMIN).expect(401);
    await h.call(executive, 'get', ADMIN).expect(403);
    await h.call(executive, 'put', ADMIN, { hidden: [] }).expect(403);
  });
});
