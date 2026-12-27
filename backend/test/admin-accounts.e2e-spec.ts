import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Admin accounts & role assignment (plan.md Phase 06, ADR 0008): list, assign, remove, replace
// scopes. Invitations are covered in admin-invite.e2e-spec.ts.
const ACCOUNTS = '/api/v1/admin/accounts';
const DOMAINS = '/api/v1/admin/content-domains';

describe('Admin accounts: /api/v1/admin/accounts', () => {
  let h: AdminHarness;
  let superAdmin: TestUser;

  const user = async (
    slug: string,
    roles: string[],
    extra: { scopes?: string[]; email?: string; deleted?: boolean } = {},
  ): Promise<TestUser> => {
    const created = await createTestUser(h.prisma, {
      fullName: slug
        .split('-')
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(' '),
      slug,
      roles,
      ...extra,
    });
    await h.signIn(created);
    return created;
  };

  const rolesPath = (member: TestUser) =>
    `${ACCOUNTS}/${member.memberId}/roles`;

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    superAdmin = await user('sam-super', ['MEMBER', 'SUPER_ADMIN'], {
      email: 'sam@example.org',
    });
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('access (ROLE-01, prd.md §3.4)', () => {
    it('requires authentication', async () => {
      const response = await h.call(null, 'get', ACCOUNTS).expect(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it.each([
      ['a Member', ['MEMBER']],
      ['a Department Admin', ['MEMBER', 'DEPARTMENT_ADMIN']],
      ['an Executive Admin', ['MEMBER', 'EXECUTIVE_ADMIN']],
    ])('refuses %s every admin-account route', async (_label, roles) => {
      const caller = await user('casey-caller', roles, {
        scopes: roles.includes('DEPARTMENT_ADMIN') ? ['GALLERY'] : [],
      });
      const target = await user('tara-target', ['MEMBER']);

      const attempts = [
        h.call(caller, 'get', ACCOUNTS),
        h.call(caller, 'get', DOMAINS),
        h.call(caller, 'post', ACCOUNTS, {
          fullName: 'New Person',
          email: 'new@example.org',
          roleCode: 'EXECUTIVE_ADMIN',
        }),
        h.call(caller, 'post', rolesPath(target), {
          roleCode: 'EXECUTIVE_ADMIN',
        }),
        h.call(caller, 'delete', `${rolesPath(superAdmin)}/SUPER_ADMIN`),
        h.call(caller, 'put', `${ACCOUNTS}/${target.memberId}/scopes`, {
          scopes: ['EVENTS'],
        }),
      ];
      for (const response of await Promise.all(attempts)) {
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
      }
      expect(h.supabase.inviteRequests()).toHaveLength(0);
      expect(
        await h.prisma.userRole.count({ where: { userId: target.userId } }),
      ).toBe(1);
    });

    it('lists the nine sections for the Super Admin', async () => {
      const response = await h.call(superAdmin, 'get', DOMAINS).expect(200);
      expect(response.body).toHaveLength(9);
      expect(response.body).toContainEqual({
        code: 'GALLERY',
        name: 'Gallery',
        description: 'Administer the gallery content domain.',
      });
    });
  });

  describe('GET list (ADM-03)', () => {
    it('lists every live account with its roles and sections, admins and members alike', async () => {
      await user('mia-member', ['MEMBER'], { email: 'mia@example.org' });
      await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY', 'EVENTS'],
      });
      await user('gone-member', ['MEMBER'], { deleted: true });
      // A roster member without an account has nothing to give a role to (ADR 0008 §1).
      const status = await h.prisma.membershipStatus.findUniqueOrThrow({
        where: { code: 'ACTIVE' },
      });
      await h.prisma.member.create({
        data: {
          fullName: 'Roster Only',
          slug: 'roster-only',
          membershipStatusId: status.id,
        },
      });

      const response = await h
        .call(superAdmin, 'get', `${ACCOUNTS}?sort=name_asc`)
        .expect(200);

      expect(response.body).toMatchObject({ total: 3, page: 1, pageSize: 20 });
      expect(
        response.body.items.map(
          (item: { slug: string; roles: string[]; scopes: string[] }) => [
            item.slug,
            item.roles,
            item.scopes,
          ],
        ),
      ).toEqual([
        [
          'dan-department',
          ['DEPARTMENT_ADMIN', 'MEMBER'],
          ['EVENTS', 'GALLERY'],
        ],
        ['mia-member', ['MEMBER'], []],
        ['sam-super', ['MEMBER', 'SUPER_ADMIN'], []],
      ]);
    });

    it('returns only the documented fields: no IEEE ID, student ID, phone or auth id', async () => {
      await createTestUser(h.prisma, {
        fullName: 'Pat Private',
        slug: 'pat-private',
        roles: ['MEMBER'],
        email: 'pat@example.org',
        phone: '+8801700000000',
        studentId: '0182220000001',
        ieeeId: 'lm00001',
      });

      const response = await h
        .call(superAdmin, 'get', `${ACCOUNTS}?search=pat`)
        .expect(200);

      const [item] = response.body.items;
      expect(Object.keys(item).sort()).toEqual([
        'createdAt',
        'email',
        'fullName',
        'id',
        'membershipStatus',
        'roles',
        'scopes',
        'slug',
      ]);
      const raw = JSON.stringify(response.body);
      for (const secret of ['+8801700000000', '0182220000001', 'lm00001']) {
        expect(raw).not.toContain(secret);
      }
    });

    it('searches names and email addresses, case-insensitively', async () => {
      await user('mia-member', ['MEMBER'], { email: 'mia.inbox@example.org' });
      await user('noah-north', ['MEMBER']);

      const byName = await h.call(superAdmin, 'get', `${ACCOUNTS}?search=NOAH`);
      const byEmail = await h.call(
        superAdmin,
        'get',
        `${ACCOUNTS}?search=inbox`,
      );

      expect(byName.body.items.map((i: { slug: string }) => i.slug)).toEqual([
        'noah-north',
      ]);
      expect(byEmail.body.items.map((i: { slug: string }) => i.slug)).toEqual([
        'mia-member',
      ]);
    });

    it('filters by admins, plain members or one role', async () => {
      await user('mia-member', ['MEMBER']);
      await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY'],
      });
      await user('eve-executive', ['MEMBER', 'EXECUTIVE_ADMIN']);

      const slugs = async (role: string) =>
        (
          await h
            .call(superAdmin, 'get', `${ACCOUNTS}?role=${role}&sort=name_asc`)
            .expect(200)
        ).body.items.map((item: { slug: string }) => item.slug);

      expect(await slugs('ADMINS')).toEqual([
        'dan-department',
        'eve-executive',
        'sam-super',
      ]);
      expect(await slugs('MEMBERS')).toEqual(['mia-member']);
      expect(await slugs('EXECUTIVE_ADMIN')).toEqual(['eve-executive']);
    });

    it('paginates with a stable order and a total', async () => {
      for (const slug of ['a-one', 'b-two', 'c-three', 'd-four']) {
        await user(slug, ['MEMBER']);
      }
      const page = (n: number) =>
        h.call(
          superAdmin,
          'get',
          `${ACCOUNTS}?sort=name_asc&pageSize=2&page=${n}`,
        );

      const [first, second, third] = await Promise.all([
        page(1),
        page(2),
        page(3),
      ]);
      const slugsOf = (response: { body: { items: { slug: string }[] } }) =>
        response.body.items.map((item) => item.slug);

      expect(first.body.total).toBe(5);
      expect(slugsOf(first)).toEqual(['a-one', 'b-two']);
      expect(slugsOf(second)).toEqual(['c-three', 'd-four']);
      expect(slugsOf(third)).toEqual(['sam-super']);
    });

    it.each([
      'pageSize=101',
      'page=0',
      'role=MEMBER_ONLY',
      'sort=random',
      'unknown=1',
    ])('rejects the query %s with 400', async (query) => {
      const response = await h
        .call(superAdmin, 'get', `${ACCOUNTS}?${query}`)
        .expect(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST :memberId/roles — promote an account', () => {
    it('makes a member a Department Admin with sections, audited, effective on the next request', async () => {
      const mia = await user('mia-member', ['MEMBER']);

      const response = await h
        .call(superAdmin, 'post', rolesPath(mia), {
          roleCode: 'DEPARTMENT_ADMIN',
          scopes: ['GALLERY'],
        })
        .expect(200);

      expect(response.body).toMatchObject({
        id: mia.memberId,
        roles: ['DEPARTMENT_ADMIN', 'MEMBER'],
        scopes: ['GALLERY'],
      });
      const assignment = await h.prisma.userRole.findFirstOrThrow({
        where: { userId: mia.userId, role: { code: 'DEPARTMENT_ADMIN' } },
      });
      expect(assignment.assignedBy).toBe(superAdmin.userId);

      // Rows of one transaction share created_at, so they are compared as a set.
      const audit = await h.prisma.auditLog.findMany({
        where: { actorUserId: superAdmin.userId },
        orderBy: { action: 'asc' },
      });
      expect(audit.map((row) => [row.action, row.entityType])).toEqual([
        ['ROLE_ASSIGN', 'user_role'],
        ['UPDATE', 'admin_scopes'],
      ]);
      expect(audit[0].afterData).toEqual({
        userId: mia.userId,
        role: 'DEPARTMENT_ADMIN',
      });
      expect(audit[1]).toMatchObject({
        entityId: mia.userId,
        beforeData: { scopes: [] },
        afterData: { scopes: ['GALLERY'] },
      });

      // The principal is resolved from the database on every request (ADR 0005 §9).
      const session = await h
        .call(mia, 'get', '/api/v1/me/session')
        .expect(200);
      expect(session.body).toMatchObject({
        roles: ['DEPARTMENT_ADMIN', 'MEMBER'],
        scopes: ['GALLERY'],
      });
    });

    it('makes a member a Super Admin, who can then manage accounts', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      await h
        .call(superAdmin, 'post', rolesPath(mia), { roleCode: 'SUPER_ADMIN' })
        .expect(200);

      await h.call(mia, 'get', ACCOUNTS).expect(200);
    });

    it('requires a section for a Department Admin', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      const response = await h
        .call(superAdmin, 'post', rolesPath(mia), {
          roleCode: 'DEPARTMENT_ADMIN',
        })
        .expect(422);
      expect(response.body.code).toBe('DEPARTMENT_ADMIN_SCOPE_REQUIRED');
      expect(
        await h.prisma.userRole.count({ where: { userId: mia.userId } }),
      ).toBe(1);
    });

    it('refuses sections for a chapter-wide role', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      const response = await h
        .call(superAdmin, 'post', rolesPath(mia), {
          roleCode: 'EXECUTIVE_ADMIN',
          scopes: ['EVENTS'],
        })
        .expect(422);
      expect(response.body.code).toBe('SCOPES_REQUIRE_DEPARTMENT_ADMIN');
    });

    it('refuses an unknown section', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      const response = await h
        .call(superAdmin, 'post', rolesPath(mia), {
          roleCode: 'DEPARTMENT_ADMIN',
          scopes: ['KITCHEN'],
        })
        .expect(422);
      expect(response.body.code).toBe('UNKNOWN_CONTENT_DOMAIN');
    });

    it('answers 409 when the account already holds the role', async () => {
      const eve = await user('eve-executive', ['MEMBER', 'EXECUTIVE_ADMIN']);
      const response = await h
        .call(superAdmin, 'post', rolesPath(eve), {
          roleCode: 'EXECUTIVE_ADMIN',
        })
        .expect(409);
      expect(response.body.code).toBe('ROLE_ALREADY_ASSIGNED');
    });

    it.each<[object, string]>([
      [{ roleCode: 'MEMBER' }, 'MEMBER is not managed here'],
      [{ roleCode: 'OWNER' }, 'an unknown role'],
      [
        { roleCode: 'DEPARTMENT_ADMIN', scopes: 'GALLERY' },
        'sections that are not a list',
      ],
      [
        { roleCode: 'DEPARTMENT_ADMIN', scopes: ['gallery'] },
        'a malformed section code',
      ],
      [{ roleCode: 'EXECUTIVE_ADMIN', extra: true }, 'an unknown field'],
    ])('rejects %j with 400 (%s)', async (body) => {
      const mia = await user('mia-member', ['MEMBER']);
      const response = await h
        .call(superAdmin, 'post', rolesPath(mia), body)
        .expect(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
    });

    it('answers 404 for an unknown, deleted or account-less member and 400 for a malformed id', async () => {
      const gone = await user('gone-member', ['MEMBER'], { deleted: true });
      const body = { roleCode: 'EXECUTIVE_ADMIN' };

      await h
        .call(
          superAdmin,
          'post',
          `${ACCOUNTS}/00000000-0000-4000-8000-000000000000/roles`,
          body,
        )
        .expect(404);
      await h.call(superAdmin, 'post', rolesPath(gone), body).expect(404);
      await h
        .call(superAdmin, 'post', `${ACCOUNTS}/not-a-uuid/roles`, body)
        .expect(400);
    });
  });

  describe('DELETE :memberId/roles/:roleCode', () => {
    it('removes a Department Admin role together with its sections, audited', async () => {
      const dan = await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY', 'EVENTS'],
      });

      const response = await h
        .call(superAdmin, 'delete', `${rolesPath(dan)}/DEPARTMENT_ADMIN`)
        .expect(200);

      expect(response.body).toMatchObject({ roles: ['MEMBER'], scopes: [] });
      expect(
        await h.prisma.adminScope.count({ where: { userId: dan.userId } }),
      ).toBe(0);
      const audit = await h.prisma.auditLog.findMany({
        where: { actorUserId: superAdmin.userId },
        orderBy: { action: 'asc' },
      });
      expect(audit.map((row) => row.action)).toEqual(['ROLE_REMOVE', 'UPDATE']);
      expect(audit[0].beforeData).toEqual({
        userId: dan.userId,
        role: 'DEPARTMENT_ADMIN',
      });
      expect(audit[1]).toMatchObject({
        beforeData: { scopes: ['EVENTS', 'GALLERY'] },
        afterData: { scopes: [] },
      });

      // Without an admin role the account is a member again: the dashboard API refuses it.
      await h.call(dan, 'get', ACCOUNTS).expect(403);
    });

    it('answers 404 ROLE_NOT_ASSIGNED for a role the account does not hold', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      const response = await h
        .call(superAdmin, 'delete', `${rolesPath(mia)}/EXECUTIVE_ADMIN`)
        .expect(404);
      expect(response.body.code).toBe('ROLE_NOT_ASSIGNED');
    });

    it('never removes MEMBER through this route', async () => {
      const mia = await user('mia-member', ['MEMBER']);
      await h
        .call(superAdmin, 'delete', `${rolesPath(mia)}/MEMBER`)
        .expect(400);
    });

    it('refuses to remove the last Super Admin, the caller included', async () => {
      const response = await h
        .call(superAdmin, 'delete', `${rolesPath(superAdmin)}/SUPER_ADMIN`)
        .expect(422);
      expect(response.body.code).toBe('LAST_SUPER_ADMIN');
      expect(
        await h.prisma.userRole.count({
          where: { role: { code: 'SUPER_ADMIN' } },
        }),
      ).toBe(1);
    });

    it('does not count a soft-deleted Super Admin as remaining', async () => {
      await user('ghost-super', ['MEMBER', 'SUPER_ADMIN'], { deleted: true });
      const response = await h
        .call(superAdmin, 'delete', `${rolesPath(superAdmin)}/SUPER_ADMIN`)
        .expect(422);
      expect(response.body.code).toBe('LAST_SUPER_ADMIN');
    });

    it('lets a Super Admin step down while another remains', async () => {
      await user('sue-second', ['MEMBER', 'SUPER_ADMIN']);
      await h
        .call(superAdmin, 'delete', `${rolesPath(superAdmin)}/SUPER_ADMIN`)
        .expect(200);
      await h.call(superAdmin, 'get', ACCOUNTS).expect(403);
    });

    it('lets exactly one of two Super Admins removing each other at once succeed', async () => {
      const sue = await user('sue-second', ['MEMBER', 'SUPER_ADMIN']);

      const results = await Promise.all([
        h.call(superAdmin, 'delete', `${rolesPath(sue)}/SUPER_ADMIN`),
        h.call(sue, 'delete', `${rolesPath(superAdmin)}/SUPER_ADMIN`),
      ]);

      // The loser is refused either way: as the last Super Admin (422), or, when the winner's change
      // lands before the loser is authorised, as no longer a Super Admin (403).
      const [won, lost] = results.map((r) => r.status).sort();
      expect(won).toBe(200);
      expect([403, 422]).toContain(lost);
      expect(
        await h.prisma.userRole.count({
          where: { role: { code: 'SUPER_ADMIN' } },
        }),
      ).toBe(1);
    });
  });

  describe('PUT :memberId/scopes', () => {
    const scopesPath = (member: TestUser) =>
      `${ACCOUNTS}/${member.memberId}/scopes`;

    it("replaces a Department Admin's sections with one audit row", async () => {
      const dan = await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY'],
      });

      const response = await h
        .call(superAdmin, 'put', scopesPath(dan), {
          scopes: ['POSTS', 'EVENTS'],
        })
        .expect(200);

      expect(response.body.scopes).toEqual(['EVENTS', 'POSTS']);
      const audit = await h.prisma.auditLog.findMany({
        where: { actorUserId: superAdmin.userId },
      });
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({
        action: 'UPDATE',
        entityType: 'admin_scopes',
        entityId: dan.userId,
        beforeData: { scopes: ['GALLERY'] },
        afterData: { scopes: ['EVENTS', 'POSTS'] },
      });
    });

    it('writes no audit row when nothing changes', async () => {
      const dan = await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY'],
      });
      await h
        .call(superAdmin, 'put', scopesPath(dan), { scopes: ['GALLERY'] })
        .expect(200);
      expect(await h.prisma.auditLog.count()).toBe(0);
    });

    it('refuses an empty list', async () => {
      const dan = await user('dan-department', ['MEMBER', 'DEPARTMENT_ADMIN'], {
        scopes: ['GALLERY'],
      });
      const response = await h
        .call(superAdmin, 'put', scopesPath(dan), { scopes: [] })
        .expect(422);
      expect(response.body.code).toBe('DEPARTMENT_ADMIN_SCOPE_REQUIRED');
    });

    it('refuses sections for an account that is not a Department Admin', async () => {
      const eve = await user('eve-executive', ['MEMBER', 'EXECUTIVE_ADMIN']);
      const response = await h
        .call(superAdmin, 'put', scopesPath(eve), { scopes: ['EVENTS'] })
        .expect(422);
      expect(response.body.code).toBe('SCOPES_REQUIRE_DEPARTMENT_ADMIN');
      expect(await h.prisma.adminScope.count()).toBe(0);
    });
  });
});
