import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { PublicReadCache } from '../src/settings/public-read-cache.js';
import { AboutService } from '../src/settings/about/about.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// About page content (plan.md Phase 10, ADR 0012): public read, Super Admin edit, sanitising.
const PUBLIC = '/api/v1/about';
const ADMIN = '/api/v1/admin/settings/about';

const EMPTY = {
  intro: null,
  affiliation: null,
  university: null,
  mission: null,
  vision: null,
  objectives: null,
  activities: [] as { key: string; description: string }[],
};

describe('About content', () => {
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

  const dropCache = () =>
    (
      h.app.get(AboutService) as unknown as {
        publicCache: PublicReadCache<unknown>;
      }
    ).publicCache.invalidate();

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    dropCache();
    superAdmin = await user('sam-super', ['MEMBER', 'SUPER_ADMIN']);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('serves empty sections and the nine ABT-03 cards before anyone edits it', async () => {
    const { body, headers } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body).toMatchObject({ intro: null, mission: null });
    expect(body).not.toHaveProperty('updatedAt');
    expect(body.activities.map((a: { title: string }) => a.title)).toEqual([
      'Technical Workshops',
      'Seminars',
      'Competitions',
      'Hackathons',
      'Research',
      'Publications',
      'Community Activities',
      'Networking',
      'Professional Development',
    ]);
    expect(headers['cache-control']).toContain('public');
  });

  it('saves, shows the change publicly at once, and audits readable text', async () => {
    await h.call(null, 'get', PUBLIC).expect(200); // warm the cache
    await h
      .call(superAdmin, 'put', ADMIN, {
        ...EMPTY,
        mission: '<p>Teach <strong>computing</strong>.</p>',
        vision: '<p></p>',
        activities: [{ key: 'seminars', description: '  Monthly   talks. ' }],
      })
      .expect(200);

    const { body } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body.mission).toBe('<p>Teach <strong>computing</strong>.</p>');
    expect(body.vision).toBeNull();
    expect(
      body.activities.find((a: { key: string }) => a.key === 'seminars'),
    ).toMatchObject({ description: 'Monthly talks.' });

    const audit = await h.prisma.auditLog.findMany({
      where: { entityId: 'about.content' },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      action: 'CREATE',
      actorUserId: superAdmin.userId,
      afterData: { mission: 'Teach computing.', Seminars: 'Monthly talks.' },
    });
  });

  it('writes nothing when nothing changed', async () => {
    const body = { ...EMPTY, intro: '<p>Hello</p>' };
    await h.call(superAdmin, 'put', ADMIN, body).expect(200);
    await h.call(superAdmin, 'put', ADMIN, body).expect(200);
    expect(
      await h.prisma.auditLog.count({ where: { entityId: 'about.content' } }),
    ).toBe(1);
  });

  it('strips XSS payloads on write', async () => {
    await h
      .call(superAdmin, 'put', ADMIN, {
        ...EMPTY,
        intro:
          '<p onclick="alert(1)">Hi<script>alert(1)</script></p><a href="javascript:alert(1)">x</a>',
      })
      .expect(200);
    const row = await h.prisma.siteSetting.findUniqueOrThrow({
      where: { key: 'about.content' },
    });
    expect(JSON.stringify(row.value)).not.toMatch(/script|onclick|javascript/i);
  });

  it('strips XSS payloads on read, even from a row written another way', async () => {
    await h.prisma.siteSetting.create({
      data: {
        key: 'about.content',
        value: {
          intro: '<p>Hi</p><img src=x onerror=alert(1)>',
          internal: 'do-not-leak',
        },
      },
    });
    dropCache();
    const { body } = await h.call(null, 'get', PUBLIC).expect(200);
    expect(body.intro).toBe('<p>Hi</p>');
    expect(JSON.stringify(body)).not.toContain('do-not-leak');
  });

  it.each([
    ['a section over the text limit', { intro: `<p>${'x'.repeat(5001)}</p>` }],
    ['a missing section', { mission: undefined }],
    ['an unknown card', { activities: [{ key: 'gaming', description: 'x' }] }],
    [
      'a card description over the limit',
      { activities: [{ key: 'seminars', description: 'x'.repeat(241) }] },
    ],
    ['an unknown field', { extra: 'x' }],
  ])('rejects %s with 400', async (_label, change) => {
    const { body } = await h
      .call(superAdmin, 'put', ADMIN, { ...EMPTY, ...change })
      .expect(400);
    expect(body.code).toBe('VALIDATION_ERROR');
  });

  it('is editable by a Super Admin only', async () => {
    await h.call(null, 'put', ADMIN, EMPTY).expect(401);
    const exec = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    for (const method of ['get', 'put'] as const) {
      const { body } = await h
        .call(exec, method, ADMIN, method === 'put' ? EMPTY : undefined)
        .expect(403);
      expect(body.code).toBe('INSUFFICIENT_PERMISSION');
    }
  });
});
