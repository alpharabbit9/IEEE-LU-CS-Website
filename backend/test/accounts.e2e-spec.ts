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
import type { ThrottlerStorageService } from '@nestjs/throttler';
import request from 'supertest';
import { PrismaService } from '../src/common/database/prisma.service.js';
import {
  assertTestDatabase,
  createTestUser,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';
import {
  authError,
  createdUser,
  type FakeSupabase,
  startFakeSupabase,
} from './helpers/fake-supabase.js';
import {
  createTokenFactory,
  type TokenFactory,
} from './helpers/token-factory.js';

// Roster-gated sign-up (ADR 0006). The database is real; Supabase Auth is a local HTTP stand-in
// reached through the real supabase-js client.
const ACCOUNTS = '/api/v1/accounts';
const SERVICE_ROLE_KEY = 'service-role-key-for-tests';
const PASSWORD = 'correct horse battery';

const signUp = {
  fullName: 'Rosa  Q. Example',
  ieeeId: 'LM99001',
  email: 'Rosa.Example@Example.com',
  password: PASSWORD,
  studentId: '0182220099001',
  department: 'CSE',
  batch: '62',
  section: 'B',
};

describe('Sign-up: POST /api/v1/accounts', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let supabase: FakeSupabase;
  let tokens: TokenFactory;
  let limiter: ThrottlerStorageService;

  const post = (body: object) =>
    request(app.getHttpServer()).post(ACCOUNTS).send(body);

  /** A roster member exactly as the import creates it: ACTIVE, IEEE ID, no account. */
  const addRosterMember = async (
    fullName: string,
    ieeeId: string,
    overrides: { deleted?: boolean } = {},
  ) => {
    const status = await prisma.membershipStatus.findUniqueOrThrow({
      where: { code: 'ACTIVE' },
      select: { id: true },
    });
    return prisma.member.create({
      data: {
        fullName,
        ieeeId,
        slug: `roster-${randomUUID().slice(0, 8)}`,
        membershipStatusId: status.id,
        deletedAt: overrides.deleted ? new Date() : null,
      },
    });
  };

  beforeAll(async () => {
    supabase = await startFakeSupabase();
    tokens = await createTokenFactory(
      `${supabase.origin}/auth/v1`,
      'authenticated',
      'unused-shared-secret',
    );
    supabase.serveJwks(tokens.jwks);
    process.env.SUPABASE_URL = supabase.origin;
    process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_ROLE_KEY;

    app = await createTestApp();
    prisma = app.get(PrismaService);
    await assertTestDatabase(prisma);
    // Imported only after AppModule has loaded it: a top-level import of this CommonJS package
    // trips Jest's ESM loader into a require cycle.
    const { getStorageToken } = await import('@nestjs/throttler');
    limiter = app.get<ThrottlerStorageService>(getStorageToken());
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
    supabase.reset();
    // The endpoint's own limit is low; each test starts with a fresh limiter.
    limiter.onApplicationShutdown();
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
    await supabase.close();
  });

  describe('when IEEE ID and name match a roster member', () => {
    it('creates a confirmed auth user, links the member and assigns MEMBER', async () => {
      const roster = await addRosterMember('Rosa Q. Example', 'lm99001');

      const response = await post(signUp).expect(201);

      expect(response.body).toEqual({ slug: roster.slug });
      const [call] = supabase.createUserRequests();
      expect(call).toEqual({
        email: 'rosa.example@example.com',
        password: PASSWORD,
        email_confirm: true,
        apiKey: SERVICE_ROLE_KEY,
      });

      const member = await prisma.member.findUniqueOrThrow({
        where: { id: roster.id },
      });
      expect(member.userId).not.toBeNull();
      expect(member).toMatchObject({
        email: 'rosa.example@example.com',
        studentId: '0182220099001',
        department: 'CSE',
        batch: '62',
        section: 'B',
        fullName: 'Rosa Q. Example',
      });

      const roles = await prisma.userRole.findMany({
        where: { userId: member.userId! },
        select: { assignedBy: true, role: { select: { code: true } } },
      });
      expect(roles).toEqual([{ assignedBy: null, role: { code: 'MEMBER' } }]);
    });

    it('audits the link and the role as the new user, without private values or the password', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      await post(signUp).expect(201);

      const audit = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'asc' },
      });
      const userId = (await prisma.member.findFirstOrThrow()).userId;
      expect(audit.map((row) => [row.action, row.actorUserId])).toEqual([
        ['UPDATE', userId],
        ['ROLE_ASSIGN', userId],
      ]);
      const serialized = JSON.stringify(audit);
      expect(serialized).not.toContain(PASSWORD);
      expect(serialized).not.toContain('rosa.example@example.com');
      expect(serialized).not.toContain('0182220099001');
      expect(audit[0].afterData).toMatchObject({
        accountLinked: true,
        section: 'B',
        privateFieldsSet: ['email', 'studentId'],
      });
    });

    it('gives the new account a working session', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      await post(signUp).expect(201);
      const { userId } = await prisma.member.findFirstOrThrow();

      const session = await request(app.getHttpServer())
        .get('/api/v1/me/session')
        .set('Authorization', `Bearer ${await tokens.asymmetric(userId!)}`)
        .expect(200);

      expect(session.body).toMatchObject({
        member: { fullName: 'Rosa Q. Example', membershipStatus: 'ACTIVE' },
        roles: ['MEMBER'],
      });
    });
  });

  describe('when the roster does not match', () => {
    const invalidIeeeId = {
      statusCode: 422,
      code: 'INVALID_IEEE_ID',
      message:
        'Invalid IEEE ID. No club member with this IEEE ID and name is on the chapter roster.',
    };

    it('rejects an IEEE ID that is not on the roster', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      const response = await post({ ...signUp, ieeeId: 'lm99002' }).expect(422);
      expect(response.body).toMatchObject(invalidIeeeId);
      expect(supabase.createUserRequests()).toHaveLength(0);
    });

    it('gives a name mismatch the same answer as an unknown ID', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      const response = await post({
        ...signUp,
        fullName: 'Rosa Example',
      }).expect(422);
      expect(response.body).toMatchObject(invalidIeeeId);
      expect(supabase.createUserRequests()).toHaveLength(0);
    });

    it('treats a soft-deleted roster member as not on the roster', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001', { deleted: true });
      await post(signUp).expect(422);
    });

    it('refuses a second account for a member who already has one', async () => {
      await createTestUser(prisma, {
        fullName: 'Rosa Q. Example',
        slug: 'rosa-q-example',
        ieeeId: 'lm99001',
      });
      const response = await post(signUp).expect(409);
      expect(response.body.code).toBe('ACCOUNT_ALREADY_EXISTS');
      expect(supabase.createUserRequests()).toHaveLength(0);
    });
  });

  describe('when a contact detail is taken', () => {
    it('refuses an email another member uses, before creating any auth user', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      await createTestUser(prisma, {
        fullName: 'Someone Else',
        slug: 'someone-else',
        email: 'ROSA.example@example.com',
      });
      const response = await post(signUp).expect(409);
      expect(response.body.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(supabase.createUserRequests()).toHaveLength(0);
    });

    it('refuses a student ID another member uses', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      await createTestUser(prisma, {
        fullName: 'Someone Else',
        slug: 'someone-else',
        studentId: '0182220099001',
      });
      const response = await post(signUp).expect(409);
      expect(response.body.code).toBe('STUDENT_ID_ALREADY_REGISTERED');
    });

    it('maps an email Supabase already knows to 409 and changes nothing', async () => {
      const roster = await addRosterMember('Rosa Q. Example', 'lm99001');
      supabase.onCreateUser(() => authError(422, 'email_exists'));

      const response = await post(signUp).expect(409);

      expect(response.body.code).toBe('EMAIL_ALREADY_REGISTERED');
      const member = await prisma.member.findUniqueOrThrow({
        where: { id: roster.id },
      });
      expect(member.userId).toBeNull();
      expect(await prisma.auditLog.count()).toBe(0);
    });
  });

  describe('when Supabase refuses or fails', () => {
    it('maps a password-policy rejection to WEAK_PASSWORD', async () => {
      await addRosterMember('Rosa Q. Example', 'lm99001');
      supabase.onCreateUser(() => authError(422, 'weak_password'));
      const response = await post(signUp).expect(422);
      expect(response.body.code).toBe('WEAK_PASSWORD');
    });

    it('answers 503 when Supabase is down, and links nothing', async () => {
      const roster = await addRosterMember('Rosa Q. Example', 'lm99001');
      supabase.onCreateUser(() => ({ status: 503, body: { msg: 'down' } }));

      const response = await post(signUp).expect(503);

      expect(response.body.code).toBe('AUTH_PROVIDER_UNAVAILABLE');
      const member = await prisma.member.findUniqueOrThrow({
        where: { id: roster.id },
      });
      expect(member.userId).toBeNull();
    });
  });

  it('deletes the auth user again when a concurrent sign-up claimed the member first', async () => {
    const roster = await addRosterMember('Rosa Q. Example', 'lm99001');
    const createdId = randomUUID();
    // The race: while this sign-up waits for Supabase, another one links the member.
    supabase.onCreateUser(async ({ email }) => {
      await prisma.member.update({
        where: { id: roster.id },
        data: { userId: randomUUID() },
      });
      return createdUser(email, createdId);
    });

    const response = await post(signUp).expect(409);

    expect(response.body.code).toBe('ACCOUNT_ALREADY_EXISTS');
    expect(supabase.deletedUserIds()).toEqual([createdId]);
    expect(await prisma.userRole.count({ where: { userId: createdId } })).toBe(
      0,
    );
    expect(await prisma.auditLog.count()).toBe(0);
  });

  describe('validation', () => {
    it('requires every field', async () => {
      const response = await post({}).expect(400);
      const fields = (response.body.details as { field: string }[]).map(
        (detail) => detail.field,
      );
      expect(fields.sort()).toEqual(
        [
          'batch',
          'department',
          'email',
          'fullName',
          'ieeeId',
          'password',
          'section',
          'studentId',
        ].sort(),
      );
    });

    it('rejects unknown fields, a short password and a bad email, without echoing values', async () => {
      const response = await post({
        ...signUp,
        email: 'not-an-email',
        password: 'short1',
        role: 'SUPER_ADMIN',
      }).expect(400);
      expect(JSON.stringify(response.body)).not.toContain('short1');
      const fields = (response.body.details as { field: string }[]).map(
        (detail) => detail.field,
      );
      expect(fields).toEqual(
        expect.arrayContaining(['email', 'password', 'role']),
      );
    });
  });

  it('is rate-limited', async () => {
    let lastStatus = 0;
    for (let attempt = 0; attempt < 11; attempt++) {
      lastStatus = (await post({ ...signUp, ieeeId: `lm9${attempt}` })).status;
    }
    expect(lastStatus).toBe(429);
  });
});
