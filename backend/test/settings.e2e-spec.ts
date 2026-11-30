import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import request from 'supertest';
import { seedSiteDefaults } from '../prisma/seed.js';
import { PUBLIC_SETTING_KEYS } from '../src/settings/settings-registry.js';
import { SiteSettingsService } from '../src/settings/site-settings.service.js';
import type { PublicReadCache } from '../src/settings/public-read-cache.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Site settings (plan.md Phase 08, ADR 0010): public read, Super Admin edits, audit, cache.
const PUBLIC = '/api/v1/settings/public';
const ADMIN = '/api/v1/admin/settings';

describe('Site settings', () => {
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

  const auditRows = () =>
    h.prisma.auditLog.findMany({
      where: { entityType: 'site_setting' },
      orderBy: { entityId: 'asc' },
    });

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    await seedSiteDefaults(h.prisma);
    // The tables were emptied behind the service's back; drop what it had cached.
    (
      h.app.get(SiteSettingsService) as unknown as {
        publicCache: PublicReadCache<unknown>;
      }
    ).publicCache.invalidate();
    superAdmin = await user('sam-super', ['MEMBER', 'SUPER_ADMIN']);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('public read', () => {
    it('returns every public key, null when unset, with shared cache headers', async () => {
      const response = await h.call(null, 'get', PUBLIC).expect(200);
      expect(Object.keys(response.body.values).sort()).toEqual(
        [...PUBLIC_SETTING_KEYS].sort(),
      );
      expect(response.body.values['chapter.name']).toBe(
        'IEEE Computer Society Leading University Student Branch Chapter',
      );
      expect(response.body.values['chapter.email']).toBeNull();
      expect(response.headers['cache-control']).toContain('public');
    });

    it('never returns a key outside the public registry', async () => {
      await h.prisma.siteSetting.create({
        data: { key: 'internal.api_key', value: 'do-not-leak' },
      });
      const response = await h.call(null, 'get', PUBLIC).expect(200);
      expect(JSON.stringify(response.body)).not.toContain('do-not-leak');
      expect(response.body.values).not.toHaveProperty('internal.api_key');

      const admin = await h.call(superAdmin, 'get', ADMIN).expect(200);
      expect(JSON.stringify(admin.body)).not.toContain('do-not-leak');
    });

    it('reflects a write immediately (cache invalidated on write)', async () => {
      await h.call(null, 'get', PUBLIC).expect(200); // warm the cache
      await h
        .call(superAdmin, 'patch', ADMIN, {
          values: { 'chapter.email': 'cs@example.org' },
        })
        .expect(200);
      const response = await h.call(null, 'get', PUBLIC).expect(200);
      expect(response.body.values['chapter.email']).toBe('cs@example.org');
    });
  });

  describe('access (Super Admin only)', () => {
    it('requires authentication', async () => {
      const response = await h.call(null, 'get', ADMIN).expect(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
      await h.call(null, 'patch', ADMIN, { values: {} }).expect(401);
    });

    it.each([
      ['a Member', ['MEMBER'], []],
      ['a Department Admin', ['MEMBER', 'DEPARTMENT_ADMIN'], ['EVENTS']],
      ['an Executive Admin', ['MEMBER', 'EXECUTIVE_ADMIN'], []],
    ])(
      'refuses %s with 403 and changes nothing',
      async (_label, roles, scopes) => {
        const caller = await user('casey-caller', roles, scopes);
        const responses = await Promise.all([
          h.call(caller, 'get', ADMIN),
          h.call(caller, 'patch', ADMIN, {
            values: { 'chapter.name': 'Hijacked' },
          }),
        ]);
        for (const response of responses) {
          expect(response.status).toBe(403);
          expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
        }
        const name = await h.prisma.siteSetting.findUnique({
          where: { key: 'chapter.name' },
        });
        expect(name?.value).not.toBe('Hijacked');
        expect(await auditRows()).toHaveLength(0);
      },
    );
  });

  describe('admin edits', () => {
    it('lists every registry key with its rules', async () => {
      const response = await h.call(superAdmin, 'get', ADMIN).expect(200);
      const email = response.body.items.find(
        (item: { key: string }) => item.key === 'chapter.email',
      );
      expect(email).toMatchObject({
        value: null,
        kind: 'email',
        isPublic: true,
        isRequired: false,
        updatedAt: null,
      });
    });

    it('creates, updates and clears values with one audit row per changed key', async () => {
      await h
        .call(superAdmin, 'patch', ADMIN, {
          values: {
            'chapter.email': 'cs@example.org',
            'chapter.address': 'Kamalbazar, Sylhet',
          },
        })
        .expect(200);
      const response = await h
        .call(superAdmin, 'patch', ADMIN, {
          values: {
            'chapter.email': ' new@example.org ',
            'chapter.address': null,
            'chapter.name':
              'IEEE Computer Society Leading University Student Branch Chapter',
          },
        })
        .expect(200);

      const byKey = Object.fromEntries(
        response.body.items.map((i: { key: string; value: unknown }) => [
          i.key,
          i.value,
        ]),
      );
      expect(byKey['chapter.email']).toBe('new@example.org');
      expect(byKey['chapter.address']).toBeNull();

      const row = await h.prisma.siteSetting.findUnique({
        where: { key: 'chapter.email' },
      });
      expect(row?.updatedBy).toBe(superAdmin.userId);

      // The unchanged chapter.name wrote nothing.
      const audit = await h.prisma.auditLog.findMany({
        where: { entityType: 'site_setting' },
        orderBy: { createdAt: 'asc' },
        select: {
          action: true,
          entityId: true,
          actorUserId: true,
          beforeData: true,
          afterData: true,
        },
      });
      expect(audit.map((a) => [a.action, a.entityId])).toEqual(
        expect.arrayContaining([
          ['CREATE', 'chapter.email'],
          ['CREATE', 'chapter.address'],
          ['UPDATE', 'chapter.email'],
          ['DELETE', 'chapter.address'],
        ]),
      );
      expect(audit).toHaveLength(4);
      expect(audit.every((a) => a.actorUserId === superAdmin.userId)).toBe(
        true,
      );
      const cleared = audit.find((a) => a.action === 'DELETE');
      expect(cleared?.beforeData).toEqual({
        key: 'chapter.address',
        value: 'Kamalbazar, Sylhet',
      });
      expect(cleared?.afterData).toBeNull();
    });

    it.each([
      ['an unknown key', { 'chapter.secret': 'x' }, 'values.chapter.secret'],
      ['an invalid email', { 'chapter.email': 'nope' }, 'values.chapter.email'],
      [
        'an http link',
        { 'chapter.github': 'http://github.com/x' },
        'values.chapter.github',
      ],
      [
        'clearing the chapter name',
        { 'chapter.name': null },
        'values.chapter.name',
      ],
      [
        'a non-text value',
        { 'chapter.location': 7 },
        'values.chapter.location',
      ],
    ])(
      'rejects %s with 400 and writes nothing',
      async (_label, values, field) => {
        const response = await h
          .call(superAdmin, 'patch', ADMIN, {
            values: { 'chapter.address': 'Valid address', ...values },
          })
          .expect(400);
        expect(response.body.code).toBe('VALIDATION_ERROR');
        expect(response.body.details).toEqual(
          expect.arrayContaining([expect.objectContaining({ field })]),
        );
        expect(
          await h.prisma.siteSetting.findUnique({
            where: { key: 'chapter.address' },
          }),
        ).toBeNull();
        expect(await auditRows()).toHaveLength(0);
      },
    );

    it('rejects a missing or non-object body', async () => {
      await h.call(superAdmin, 'patch', ADMIN, {}).expect(400);
      await h.call(superAdmin, 'patch', ADMIN, { values: ['x'] }).expect(400);
      await h.call(superAdmin, 'patch', ADMIN, { values: {} }).expect(400);
    });

    it('documents the routes in Swagger', async () => {
      const response = await request(h.app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      expect(Object.keys(response.body.paths)).toEqual(
        expect.arrayContaining([
          '/api/v1/settings/public',
          '/api/v1/admin/settings',
          '/api/v1/navigation',
          '/api/v1/admin/navigation',
          '/api/v1/admin/navigation/order',
          '/api/v1/admin/navigation/{id}',
        ]),
      );
    });
  });
});
