import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AccessControlModule } from '../src/access-control/access-control.module.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import {
  assertTestDatabase,
  createTestUser,
  grantPermission,
  type TestUser,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';
import { GuardedController } from './helpers/guarded.controller.js';
import { type JwksServer, startJwksServer } from './helpers/jwks-server.js';
import {
  createTokenFactory,
  type TokenFactory,
} from './helpers/token-factory.js';

// Authorization: role → permission → scope, server-side only (ROLE-01, ROLE-02; Architecture.md
// §82; ADR 0005 §5–§7). The guarded routes are test-only and never shipped (plan.md Phase 03).
// The permissions below are fixtures: Phase 03 seeds none (RD-10).
describe('Authorization through the guarded test routes', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwks: JwksServer;
  let tokens: TokenFactory;
  const users: Record<string, TestUser> = {};

  beforeAll(async () => {
    jwks = await startJwksServer();
    tokens = await createTokenFactory(
      `${jwks.origin}/auth/v1`,
      'authenticated',
      'attacker-chosen-shared-secret',
    );
    jwks.serve(tokens.jwks);
    process.env.SUPABASE_URL = jwks.origin;

    app = await createTestApp({
      controllers: [GuardedController],
      imports: [AccessControlModule],
    });
    prisma = app.get(PrismaService);
    await assertTestDatabase(prisma);
    await truncateMutableTables(prisma);

    // `dashboard.access` is deliberately NOT mapped to SUPER_ADMIN: it proves there is no implicit
    // Super Admin bypass (ADR 0005 §5).
    await grantPermission(prisma, 'dashboard.access', [
      'DEPARTMENT_ADMIN',
      'EXECUTIVE_ADMIN',
    ]);
    await grantPermission(prisma, 'event.update', [
      'DEPARTMENT_ADMIN',
      'EXECUTIVE_ADMIN',
      'SUPER_ADMIN',
    ]);
    await grantPermission(prisma, 'member.update', [
      'EXECUTIVE_ADMIN',
      'SUPER_ADMIN',
    ]);

    users.member = await createTestUser(prisma, {
      fullName: 'Plain Member',
      slug: 'plain-member',
      roles: ['MEMBER'],
    });
    users.departmentAdmin = await createTestUser(prisma, {
      fullName: 'Events Lead',
      slug: 'events-lead',
      roles: ['DEPARTMENT_ADMIN'],
      scopes: ['EVENTS'],
    });
    users.executiveAdmin = await createTestUser(prisma, {
      fullName: 'Chapter Secretary',
      slug: 'chapter-secretary',
      roles: ['EXECUTIVE_ADMIN'],
    });
    users.superAdmin = await createTestUser(prisma, {
      fullName: 'Chapter Chair',
      slug: 'chapter-chair',
      roles: ['SUPER_ADMIN'],
    });
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
    await jwks.close();
  });

  const as = async (who: keyof typeof users) =>
    `Bearer ${await tokens.asymmetric(users[who].userId)}`;
  const get = (path: string) => request(app.getHttpServer()).get(path);
  const manage = async (who: keyof typeof users, targetRoles: string[]) =>
    request(app.getHttpServer())
      .post('/api/v1/guarded/manage')
      .set('Authorization', await as(who))
      .send({ targetRoles });

  describe('authentication comes first', () => {
    it('rejects an unauthenticated call to a permission-guarded route with 401', async () => {
      const response = await get('/api/v1/guarded/dashboard');

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it('lets a @Public() route through without a token', async () => {
      await get('/api/v1/guarded/open').expect(200, { ok: true });
    });

    it('lets any live member reach an authentication-only route', async () => {
      const response = await get('/api/v1/guarded/authenticated').set(
        'Authorization',
        await as('member'),
      );

      expect(response.status).toBe(200);
      expect(response.body.roles).toEqual(['MEMBER']);
    });
  });

  describe('permissions (ROLE-01)', () => {
    it('Member cannot access the dashboard (Architecture §82)', async () => {
      const response = await get('/api/v1/guarded/dashboard').set(
        'Authorization',
        await as('member'),
      );

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });

    it('allows a role that holds the permission', async () => {
      await get('/api/v1/guarded/dashboard')
        .set('Authorization', await as('executiveAdmin'))
        .expect(200);
    });

    it('gives Super Admin no implicit bypass: an unmapped permission is refused', async () => {
      const response = await get('/api/v1/guarded/dashboard').set(
        'Authorization',
        await as('superAdmin'),
      );

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });
  });

  describe('Department Admin scope (ROLE-02)', () => {
    it('allows a Department Admin inside their content domain', async () => {
      await get('/api/v1/guarded/domain/EVENTS')
        .set('Authorization', await as('departmentAdmin'))
        .expect(200);
    });

    it('Department Admin cannot access outside scope (Architecture §82)', async () => {
      const response = await get('/api/v1/guarded/domain/GALLERY').set(
        'Authorization',
        await as('departmentAdmin'),
      );

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
    });

    it('checks the permission before the scope', async () => {
      const response = await get('/api/v1/guarded/domain/EVENTS').set(
        'Authorization',
        await as('member'),
      );

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });

    it('does not narrow chapter-wide roles', async () => {
      for (const who of ['executiveAdmin', 'superAdmin'] as const) {
        await get('/api/v1/guarded/domain/GALLERY')
          .set('Authorization', await as(who))
          .expect(200);
      }
    });
  });

  describe('managing accounts (ADR 0005 §7)', () => {
    it('Executive Admin cannot manage Super Admin (Architecture §82)', async () => {
      const response = await manage('executiveAdmin', ['SUPER_ADMIN']);

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });

    it('Executive Admin cannot manage any administrative account', async () => {
      for (const role of ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN']) {
        const response = await manage('executiveAdmin', [role]);
        expect(response.status).toBe(403);
      }
    });

    it('Executive Admin can manage an ordinary member', async () => {
      await manage('executiveAdmin', ['MEMBER']).then((response) =>
        expect(response.status).toBe(201),
      );
    });

    it('Super Admin can manage roles, including other Super Admins (Architecture §82)', async () => {
      for (const role of ['SUPER_ADMIN', 'EXECUTIVE_ADMIN', 'MEMBER']) {
        const response = await manage('superAdmin', [role]);
        expect(response.status).toBe(201);
      }
    });

    it('a Department Admin without the permission is refused before the policy runs', async () => {
      const response = await manage('departmentAdmin', ['MEMBER']);

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });
  });
});
