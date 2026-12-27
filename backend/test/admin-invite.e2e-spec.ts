import { randomUUID } from 'node:crypto';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { PERMISSIONS } from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  SERVICE_ROLE_KEY,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';
import { authError, createdUser } from './helpers/fake-supabase.js';

// provisionAccount through POST /api/v1/admin/accounts (plan.md Phase 06, ADR 0008 §5, §7).
// The database is real; Supabase Auth is a local stand-in reached through the real supabase-js.
const ACCOUNTS = '/api/v1/admin/accounts';

const galleryAdmin = {
  fullName: '  Mona   Media ',
  email: ' Mona.Media@Example.org ',
  roleCode: 'DEPARTMENT_ADMIN',
  scopes: ['GALLERY'],
};

describe('Admin invitations: POST /api/v1/admin/accounts', () => {
  let h: AdminHarness;
  let superAdmin: TestUser;

  const invite = (body: object) => h.call(superAdmin, 'post', ACCOUNTS, body);

  /** Nothing of an invitation may remain in the database. */
  const expectNothingPersisted = async () => {
    expect(await h.prisma.member.count()).toBe(1); // the Super Admin only
    expect(await h.prisma.userRole.count()).toBe(2); // their MEMBER + SUPER_ADMIN
    expect(await h.prisma.adminScope.count()).toBe(0);
    expect(await h.prisma.membershipStatusHistory.count()).toBe(0);
    expect(await h.prisma.auditLog.count()).toBe(0);
  };

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    superAdmin = await createTestUser(h.prisma, {
      fullName: 'Sam Super',
      slug: 'sam-super',
      roles: ['MEMBER', 'SUPER_ADMIN'],
    });
    await h.signIn(superAdmin);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('a Media Department Admin (scope GALLERY), the report case', () => {
    it('invites through Supabase and records the account in one transaction', async () => {
      const response = await invite(galleryAdmin).expect(201);

      expect(h.supabase.inviteRequests()).toEqual([
        {
          email: 'mona.media@example.org',
          redirectTo: 'http://localhost:3000/auth/callback?next=/set-password',
          apiKey: SERVICE_ROLE_KEY,
        },
      ]);
      expect(response.body).toMatchObject({
        slug: 'mona-media',
        fullName: 'Mona Media',
        email: 'mona.media@example.org',
        membershipStatus: 'ACTIVE',
        roles: ['DEPARTMENT_ADMIN', 'MEMBER'],
        scopes: ['GALLERY'],
      });

      const member = await h.prisma.member.findUniqueOrThrow({
        where: { id: response.body.id },
      });
      expect(member.userId).not.toBeNull();
      const roles = await h.prisma.userRole.findMany({
        where: { userId: member.userId! },
        select: { assignedBy: true, role: { select: { code: true } } },
        orderBy: { role: { code: 'asc' } },
      });
      expect(roles).toEqual([
        { assignedBy: superAdmin.userId, role: { code: 'DEPARTMENT_ADMIN' } },
        { assignedBy: superAdmin.userId, role: { code: 'MEMBER' } },
      ]);

      const history = await h.prisma.membershipStatusHistory.findMany({
        where: { memberId: member.id },
        select: {
          fromStatusId: true,
          changedBy: true,
          toStatus: { select: { code: true } },
        },
      });
      expect(history).toEqual([
        {
          fromStatusId: null,
          changedBy: superAdmin.userId,
          toStatus: { code: 'ACTIVE' },
        },
      ]);
    });

    it('audits the member, both roles and the sections as the Super Admin, without the email', async () => {
      await invite(galleryAdmin).expect(201);

      const rows = await h.prisma.auditLog.findMany();
      expect(rows.every((row) => row.actorUserId === superAdmin.userId)).toBe(
        true,
      );
      // Rows of one transaction share created_at, so they are compared sorted.
      const summary = rows
        .map((row) => {
          const after = row.afterData as { role?: string };
          return `${row.action} ${row.entityType} ${after.role ?? ''}`.trim();
        })
        .sort();
      expect(summary).toEqual([
        'CREATE member',
        'ROLE_ASSIGN user_role DEPARTMENT_ADMIN',
        'ROLE_ASSIGN user_role MEMBER',
        'UPDATE admin_scopes',
      ]);
      const byType = (type: string) =>
        rows.find((row) => row.entityType === type)!;
      expect(byType('member').afterData).toEqual({
        slug: 'mona-media',
        fullName: 'Mona Media',
        membershipStatus: 'ACTIVE',
        via: 'admin-invite',
      });
      expect(byType('admin_scopes').afterData).toEqual({ scopes: ['GALLERY'] });
      expect(JSON.stringify(rows)).not.toContain('mona.media@example.org');
    });

    it('signs in as the new admin with the restricted role on the next request', async () => {
      const response = await invite(galleryAdmin).expect(201);
      const member = await h.prisma.member.findUniqueOrThrow({
        where: { id: response.body.id },
      });
      const invited: TestUser = {
        userId: member.userId!,
        memberId: member.id,
        slug: member.slug,
      };
      await h.signIn(invited);

      const session = await h
        .call(invited, 'get', '/api/v1/me/session')
        .expect(200);
      expect(session.body).toMatchObject({
        roles: ['DEPARTMENT_ADMIN', 'MEMBER'],
        // Usable only inside the sections below (ADR 0013 §1).
        permissions: PERMISSIONS.filter(({ roles }) =>
          (roles as readonly string[]).includes('DEPARTMENT_ADMIN'),
        )
          .map(({ code }) => code)
          .sort(),
        scopes: ['GALLERY'],
      });
      for (const chapterWide of [
        'admin.manage',
        'audit.read',
        'settings.manage',
        'position.manage',
        'certificate.issue',
      ]) {
        expect(session.body.permissions).not.toContain(chapterWide);
      }
      // Restricted: a Department Admin cannot manage admin accounts.
      await h.call(invited, 'get', ACCOUNTS).expect(403);
    });
  });

  it('invites an Executive Admin without sections', async () => {
    const response = await invite({
      fullName: 'Ezra Exec',
      email: 'ezra@example.org',
      roleCode: 'EXECUTIVE_ADMIN',
    }).expect(201);
    expect(response.body).toMatchObject({
      roles: ['EXECUTIVE_ADMIN', 'MEMBER'],
      scopes: [],
    });
  });

  describe('refused before any email is sent', () => {
    it.each<[object, string]>([
      [{ ...galleryAdmin, scopes: [] }, 'DEPARTMENT_ADMIN_SCOPE_REQUIRED'],
      [
        { ...galleryAdmin, scopes: undefined },
        'DEPARTMENT_ADMIN_SCOPE_REQUIRED',
      ],
      [
        { ...galleryAdmin, roleCode: 'SUPER_ADMIN' },
        'SCOPES_REQUIRE_DEPARTMENT_ADMIN',
      ],
      [{ ...galleryAdmin, scopes: ['KITCHEN'] }, 'UNKNOWN_CONTENT_DOMAIN'],
    ])('%j → 422 %s', async (body, code) => {
      const response = await invite(body).expect(422);
      expect(response.body.code).toBe(code);
      expect(h.supabase.inviteRequests()).toHaveLength(0);
      await expectNothingPersisted();
    });

    it.each<[object, string]>([
      [{ ...galleryAdmin, roleCode: 'MEMBER' }, 'MEMBER role'],
      [{ ...galleryAdmin, email: 'not-an-email' }, 'malformed email'],
      [{ ...galleryAdmin, fullName: 'A' }, 'one-letter name'],
      [{ ...galleryAdmin, password: 'secret123' }, 'unknown field'],
    ])('%j → 400 (%s)', async (body) => {
      const response = await invite(body).expect(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
      expect(h.supabase.inviteRequests()).toHaveLength(0);
    });

    it('answers 409 when a member already holds the email', async () => {
      await createTestUser(h.prisma, {
        fullName: 'Mona Existing',
        slug: 'mona-existing',
        email: 'mona.media@example.org',
      });

      const response = await invite(galleryAdmin).expect(409);

      expect(response.body.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(response.body.message).toContain('give them a role there');
      expect(h.supabase.inviteRequests()).toHaveLength(0);
    });
  });

  describe('when Supabase refuses the invitation (ADR 0008 §7)', () => {
    it.each<[number, string, number, string]>([
      [422, 'email_exists', 409, 'EMAIL_ALREADY_REGISTERED'],
      [400, 'email_address_not_authorized', 422, 'INVITE_NOT_SENT'],
      [429, 'over_email_send_rate_limit', 429, 'RATE_LIMITED'],
      [500, 'unexpected_failure', 503, 'AUTH_PROVIDER_UNAVAILABLE'],
    ])(
      'maps %i %s to %i %s and writes nothing',
      async (status, providerCode, expectedStatus, code) => {
        h.supabase.onInvite(() => authError(status, providerCode));

        const response = await invite(galleryAdmin).expect(expectedStatus);

        expect(response.body.code).toBe(code);
        expect(h.supabase.deletedUserIds()).toEqual([]);
        await expectNothingPersisted();
      },
    );
  });

  describe('compensation when the database step fails', () => {
    it('deletes the invited auth user and leaves no trace when a sign-up takes the email first', async () => {
      const invitedId = randomUUID();
      h.supabase.onInvite(async ({ email }) => {
        // A concurrent roster sign-up claims the address between the check and the transaction.
        await createTestUser(h.prisma, {
          fullName: 'Racing Member',
          slug: 'racing-member',
          email,
        });
        return createdUser(email, invitedId);
      });

      const response = await invite(galleryAdmin).expect(409);

      expect(response.body.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(h.supabase.deletedUserIds()).toEqual([invitedId]);
      expect(
        await h.prisma.userRole.count({ where: { userId: invitedId } }),
      ).toBe(0);
      expect(await h.prisma.adminScope.count()).toBe(0);
      expect(
        await h.prisma.member.count({ where: { userId: invitedId } }),
      ).toBe(0);
      expect(await h.prisma.membershipStatusHistory.count()).toBe(0);
      expect(await h.prisma.auditLog.count()).toBe(0);
    });
  });
});
