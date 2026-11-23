import { randomUUID } from 'node:crypto';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/common/database/prisma.service.js';
import {
  assertTestDatabase,
  createTestUser,
  grantPermission,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';
import { type JwksServer, startJwksServer } from './helpers/jwks-server.js';
import {
  createTokenFactory,
  type TokenFactory,
} from './helpers/token-factory.js';

// Authentication and principal resolution (plan.md Phase 03; ADR 0005 §1, §8, §9). Tokens are
// signed locally and the key set is served over real HTTP; no real Supabase project is involved.
const SESSION = '/api/v1/me/session';
const AUDIENCE = 'authenticated';

describe('Authentication: GET /api/v1/me/session', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwks: JwksServer;
  let tokens: TokenFactory;

  const session = (token?: string) => {
    const call = request(app.getHttpServer()).get(SESSION);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  beforeAll(async () => {
    jwks = await startJwksServer();
    tokens = await createTokenFactory(
      `${jwks.origin}/auth/v1`,
      AUDIENCE,
      'attacker-chosen-shared-secret',
    );
    jwks.serve(tokens.jwks);
    // AppModule reads the environment when createTestApp first imports it.
    process.env.SUPABASE_URL = jwks.origin;

    app = await createTestApp();
    prisma = app.get(PrismaService);
    await assertTestDatabase(prisma);
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
    await jwks.close();
  });

  describe('a valid asymmetric (ES256) token', () => {
    it('returns the session resolved from the database', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Ada Lovelace',
        slug: 'ada-lovelace',
        roles: ['MEMBER'],
      });

      const response = await session(await tokens.asymmetric(user.userId));

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        member: {
          id: user.memberId,
          slug: 'ada-lovelace',
          fullName: 'Ada Lovelace',
          preferredName: null,
          photoUrl: null,
          membershipStatus: 'ACTIVE',
        },
        roles: ['MEMBER'],
        permissions: [],
        scopes: [],
      });
    });

    it('never exposes private member fields or the auth user id in the raw body', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Grace Hopper',
        slug: 'grace-hopper',
        roles: ['MEMBER'],
        email: 'grace.private@example.org',
        phone: '+8801700000000',
        studentId: 'STU-PRIVATE-77',
        ieeeId: 'IEEE-PRIVATE-99',
      });

      const response = await session(await tokens.asymmetric(user.userId));

      expect(response.status).toBe(200);
      for (const secret of [
        'grace.private@example.org',
        '+8801700000000',
        'STU-PRIVATE-77',
        'IEEE-PRIVATE-99',
        user.userId,
      ]) {
        expect(response.text).not.toContain(secret);
      }
      for (const key of ['email', 'phone', 'studentId', 'ieeeId', 'userId']) {
        expect(response.text).not.toContain(`"${key}"`);
      }
    });

    it('resolves permissions through role_permissions and scopes through admin_scopes', async () => {
      await grantPermission(prisma, 'event.update', ['DEPARTMENT_ADMIN']);
      const user = await createTestUser(prisma, {
        fullName: 'Media Lead',
        slug: 'media-lead',
        roles: ['DEPARTMENT_ADMIN'],
        scopes: ['GALLERY', 'EVENTS'],
      });

      const response = await session(await tokens.asymmetric(user.userId));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        roles: ['DEPARTMENT_ADMIN'],
        permissions: ['event.update'],
        scopes: ['EVENTS', 'GALLERY'],
      });
    });

    it('fetches the key set once and serves later requests from the cache', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Cache Check',
        slug: 'cache-check',
        roles: ['MEMBER'],
      });
      const token = await tokens.asymmetric(user.userId);

      await session(token).expect(200);
      const afterFirst = jwks.requestCount();
      await session(token).expect(200);
      await session(token).expect(200);

      expect(afterFirst).toBeGreaterThanOrEqual(1);
      expect(jwks.requestCount()).toBe(afterFirst);
    });
  });

  describe('rejected tokens → 401 UNAUTHENTICATED', () => {
    const sub = randomUUID();
    const cases: [string, (t: TokenFactory) => Promise<string> | string][] = [
      ['a malformed token', () => 'not-a-jwt'],
      ['a token signed by an unpublished key', (t) => t.wrongKey(sub)],
      ['a token naming an unknown key id', (t) => t.unknownKid(sub)],
      ['a token from a different issuer', (t) => t.foreignIssuer(sub)],
      ['a token for a different audience', (t) => t.wrongAudience(sub)],
      ['a token with no subject', (t) => t.withoutSubject()],
      ['a token whose subject is not a UUID', (t) => t.asymmetric('admin')],
      ['an unsigned alg:none token', (t) => t.unsigned(sub)],
      ['a legacy HS256 shared-secret token', (t) => t.symmetric(sub)],
      ['an HS512 token', (t) => t.unsupportedAlgorithm(sub)],
    ];

    it.each(cases)('%s', async (_label, build) => {
      const response = await session(await build(tokens));

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it('a missing Authorization header', async () => {
      const response = await session();

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it('a non-Bearer Authorization header', async () => {
      const response = await request(app.getHttpServer())
        .get(SESSION)
        .set('Authorization', 'Basic dXNlcjpwYXNz');

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it('an expired token, with a message that tells the client to refresh', async () => {
      const response = await session(await tokens.expired(sub));

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        code: 'UNAUTHENTICATED',
        message: 'Authentication token has expired.',
      });
    });
  });

  describe('principal resolution (always from PostgreSQL)', () => {
    it('rejects a valid token with no member behind it', async () => {
      const response = await session(await tokens.asymmetric(randomUUID()));

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        code: 'UNAUTHENTICATED',
        message: 'No active chapter member is linked to this account.',
      });
    });

    it('rejects a soft-deleted member, so deleting a member revokes access', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Former Member',
        slug: 'former-member',
        roles: ['EXECUTIVE_ADMIN'],
        deleted: true,
      });

      const response = await session(await tokens.asymmetric(user.userId));

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it.each(['ALUMNI', 'INACTIVE'])(
      'authenticates a %s member: membership status never decides access',
      async (membershipStatus) => {
        const user = await createTestUser(prisma, {
          fullName: `Status ${membershipStatus}`,
          slug: `status-${membershipStatus.toLowerCase()}`,
          roles: ['MEMBER'],
          membershipStatus,
        });

        const response = await session(await tokens.asymmetric(user.userId));

        expect(response.status).toBe(200);
        expect(response.body.member.membershipStatus).toBe(membershipStatus);
        expect(response.body.roles).toEqual(['MEMBER']);
      },
    );

    it('ignores role claims inside the token', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Claim Forger',
        slug: 'claim-forger',
        roles: ['MEMBER'],
      });
      const forged = await tokens.asymmetric(user.userId, {
        role: 'service_role',
        roles: ['SUPER_ADMIN'],
        app_metadata: { role: 'SUPER_ADMIN', roles: ['SUPER_ADMIN'] },
        user_metadata: { role: 'SUPER_ADMIN' },
      });

      const response = await session(forged);

      expect(response.status).toBe(200);
      expect(response.body.roles).toEqual(['MEMBER']);
      expect(response.body.permissions).toEqual([]);
    });

    it('reflects a role change on the very next request (no principal cache)', async () => {
      const user = await createTestUser(prisma, {
        fullName: 'Promoted Member',
        slug: 'promoted-member',
        roles: ['MEMBER'],
      });
      const token = await tokens.asymmetric(user.userId);
      expect((await session(token)).body.roles).toEqual(['MEMBER']);

      const role = await prisma.role.findUniqueOrThrow({
        where: { code: 'EXECUTIVE_ADMIN' },
      });
      await prisma.userRole.create({
        data: { userId: user.userId, roleId: role.id },
      });

      expect((await session(token)).body.roles).toEqual([
        'EXECUTIVE_ADMIN',
        'MEMBER',
      ]);
    });
  });

  describe('Swagger', () => {
    it('documents /api/v1/me/session behind bearer auth', async () => {
      const response = await request(app.getHttpServer()).get('/api/docs-json');

      expect(response.status).toBe(200);
      expect(response.body.components.securitySchemes.bearer).toMatchObject({
        type: 'http',
        scheme: 'bearer',
      });
      const operation = response.body.paths['/api/v1/me/session'].get;
      expect(operation.security).toEqual([{ bearer: [] }]);
      expect(Object.keys(operation.responses)).toEqual(
        expect.arrayContaining(['200', '401']),
      );
    });
  });
});
