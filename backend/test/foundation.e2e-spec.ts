import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/common/database/prisma.service.js';
import {
  CONTENT_DOMAINS,
  DEFAULT_NAVIGATION,
  DEFAULT_SETTINGS,
  MEMBERSHIP_STATUSES,
  PERMISSIONS,
  ROLES,
  seed,
} from '../prisma/seed.js';
import { createTestApp } from './helpers/create-test-app.js';

// Phase 02 database foundation (schema.md §7–8, §23, §29–32; ADR 0004). Runs against the real
// Postgres in backend/.env.test. Tables with auth-user ids (user_id, changed_by, actor_user_id)
// hold plain UUIDs with no FK (RD-04), so these fixed UUIDs need not reference any row.
const AUTH_USER_A = '11111111-1111-1111-1111-111111111111';
const AUTH_USER_B = '22222222-2222-2222-2222-222222222222';

// Only these tables may exist after the migrations (plus Prisma's own bookkeeping): the ten
// foundation tables and Phase 08's settings and navigation (RD-03).
const EXPECTED_TABLES = [
  'achievement_categories',
  'achievements',
  'admin_scopes',
  'applications',
  'audit_logs',
  'certificates',
  'contact_messages',
  'content_domains',
  'event_categories',
  'event_participation_roles',
  'event_participations',
  'event_partners',
  'event_registration_fields',
  'event_registrations',
  'event_speakers',
  'events',
  'gallery_albums',
  'gallery_items',
  'history_entries',
  'member_links',
  'members',
  'membership_status_history',
  'membership_statuses',
  'navigation_items',
  'notifications',
  'partners',
  'permissions',
  'position_titles',
  'positions',
  'post_tags',
  'post_types',
  'posts',
  'project_categories',
  'project_members',
  'project_tags',
  'projects',
  'publication_authors',
  'publication_types',
  'publications',
  'role_permissions',
  'roles',
  'sessions',
  'site_settings',
  'submission_status_history',
  'submissions',
  'tags',
  'teams',
  'user_roles',
];

// Truncated after every test; the seeded reference tables (roles, statuses, domains) are left intact.
const MUTABLE_TABLES = [
  'audit_logs',
  'membership_status_history',
  'user_roles',
  'admin_scopes',
  'member_links',
  'members',
];

describe('Phase 02 database foundation', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  async function statusId(code: string): Promise<string> {
    const status = await prisma.membershipStatus.findUniqueOrThrow({
      where: { code },
    });
    return status.id;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);

    // Hard guard: never mutate anything but the dedicated test database.
    const [{ db }] = await prisma.$queryRaw<{ db: string }[]>`
      SELECT current_database() AS db
    `;
    if (db !== 'ieee_lu_cs_test') {
      throw new Error(
        `Refusing to run: connected to "${db}", expected "ieee_lu_cs_test". Configure backend/.env.test.`,
      );
    }

    await seed(prisma);
  });

  afterEach(async () => {
    const tables = MUTABLE_TABLES.map((table) => `"${table}"`).join(', ');
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE`);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('migration', () => {
    it('creates exactly the in-scope tables and nothing else', async () => {
      const rows = await prisma.$queryRaw<{ tablename: string }[]>`
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
        ORDER BY tablename
      `;
      expect(rows.map((row) => row.tablename)).toEqual(EXPECTED_TABLES);
    });

    it('keeps audit_logs append-only (no updated_at or deleted_at)', async () => {
      const columns = await prisma.$queryRaw<{ column_name: string }[]>`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'audit_logs'
      `;
      const names = columns.map((column) => column.column_name);
      expect(names).toContain('created_at');
      expect(names).not.toContain('updated_at');
      expect(names).not.toContain('deleted_at');
    });
  });

  describe('seed', () => {
    it('is idempotent and seeds no members', async () => {
      // beforeAll already seeded once; run twice more and confirm nothing duplicates.
      await seed(prisma);
      await seed(prisma);

      const [
        roles,
        statuses,
        domains,
        permissions,
        rolePermissions,
        members,
        settings,
        navigationItems,
      ] = await Promise.all([
        prisma.role.count(),
        prisma.membershipStatus.count(),
        prisma.contentDomain.count(),
        prisma.permission.count(),
        prisma.rolePermission.count(),
        prisma.member.count(),
        prisma.siteSetting.count(),
        prisma.navigationItem.count(),
      ]);

      expect({
        roles,
        statuses,
        domains,
        permissions,
        rolePermissions,
        members,
        settings,
        navigationItems,
      }).toEqual({
        roles: ROLES.length,
        statuses: MEMBERSHIP_STATUSES.length,
        domains: CONTENT_DOMAINS.length,
        // Permissions arrive with the phase that guards an endpoint (RD-10): admin.manage, Phase 06.
        permissions: PERMISSIONS.length,
        rolePermissions: PERMISSIONS.reduce(
          (total, permission) => total + permission.roles.length,
          0,
        ),
        members: 0,
        settings: DEFAULT_SETTINGS.length,
        // Each link, plus one heading per distinct `under` group.
        navigationItems:
          DEFAULT_NAVIGATION.length +
          new Set(
            DEFAULT_NAVIGATION.flatMap((item) =>
              item.under ? [`${item.location}/${item.under}`] : [],
            ),
          ).size,
      });
    });

    it('maps admin.manage to SUPER_ADMIN only (prd.md §3.4)', async () => {
      const holders = await prisma.rolePermission.findMany({
        where: { permission: { code: 'admin.manage' } },
        select: { role: { select: { code: true } } },
      });
      expect(holders.map(({ role }) => role.code)).toEqual(['SUPER_ADMIN']);
    });

    it('seeds the documented role, status and domain codes', async () => {
      const roleCodes = (
        await prisma.role.findMany({ orderBy: { code: 'asc' } })
      ).map((role) => role.code);
      const statusCodes = (
        await prisma.membershipStatus.findMany({ orderBy: { code: 'asc' } })
      ).map((status) => status.code);
      const domainCodes = (
        await prisma.contentDomain.findMany({ orderBy: { code: 'asc' } })
      ).map((domain) => domain.code);

      expect(roleCodes).toEqual([...ROLES].map((role) => role.code).sort());
      expect(statusCodes).toEqual(
        [...MEMBERSHIP_STATUSES].map((status) => status.code).sort(),
      );
      expect(domainCodes).toEqual(
        [...CONTENT_DOMAINS].map((domain) => domain.code).sort(),
      );
    });
  });

  describe('unique constraints', () => {
    it('rejects a duplicate role code', async () => {
      await expect(
        prisma.role.create({ data: { code: 'MEMBER', name: 'Duplicate' } }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('rejects a duplicate membership status code', async () => {
      await expect(
        prisma.membershipStatus.create({
          data: { code: 'ACTIVE', name: 'Duplicate', displayOrder: 99 },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('rejects a duplicate content domain code', async () => {
      await expect(
        prisma.contentDomain.create({
          data: { code: 'EVENTS', name: 'Duplicate' },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('rejects a duplicate member slug', async () => {
      const membershipStatusId = await statusId('ACTIVE');
      await prisma.member.create({
        data: {
          slug: 'ada-lovelace',
          fullName: 'Ada Lovelace',
          membershipStatusId,
        },
      });
      await expect(
        prisma.member.create({
          data: {
            slug: 'ada-lovelace',
            fullName: 'Ada L.',
            membershipStatusId,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('rejects a duplicate member user_id', async () => {
      const membershipStatusId = await statusId('ACTIVE');
      await prisma.member.create({
        data: {
          slug: 'grace-hopper',
          fullName: 'Grace Hopper',
          userId: AUTH_USER_A,
          membershipStatusId,
        },
      });
      await expect(
        prisma.member.create({
          data: {
            slug: 'grace-h',
            fullName: 'Grace H.',
            userId: AUTH_USER_A,
            membershipStatusId,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('rejects duplicate private identifiers (email, ieee_id)', async () => {
      const membershipStatusId = await statusId('ACTIVE');
      await prisma.member.create({
        data: {
          slug: 'katherine-johnson',
          fullName: 'Katherine Johnson',
          email: 'katherine@example.org',
          ieeeId: 'IEEE-0001',
          membershipStatusId,
        },
      });
      await expect(
        prisma.member.create({
          data: {
            slug: 'kj-2',
            fullName: 'K. Johnson',
            email: 'katherine@example.org',
            membershipStatusId,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
      await expect(
        prisma.member.create({
          data: {
            slug: 'kj-3',
            fullName: 'K. Johnson',
            ieeeId: 'IEEE-0001',
            membershipStatusId,
          },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });
  });

  describe('foreign-key delete rules', () => {
    it('blocks deleting a membership status referenced by a member (RESTRICT)', async () => {
      const membershipStatusId = await statusId('ACTIVE');
      await prisma.member.create({
        data: {
          slug: 'margaret-hamilton',
          fullName: 'Margaret Hamilton',
          membershipStatusId,
        },
      });

      await expect(
        prisma.membershipStatus.delete({ where: { id: membershipStatusId } }),
      ).rejects.toMatchObject({ code: 'P2003' });

      expect(
        await prisma.membershipStatus.findUnique({
          where: { id: membershipStatusId },
        }),
      ).not.toBeNull();
    });

    it('blocks deleting a status referenced only by status history (RESTRICT)', async () => {
      const applicantId = await statusId('APPLICANT');
      const activeId = await statusId('ACTIVE');
      const member = await prisma.member.create({
        data: {
          slug: 'radia-perlman',
          fullName: 'Radia Perlman',
          membershipStatusId: applicantId,
        },
      });
      await prisma.membershipStatusHistory.create({
        data: {
          memberId: member.id,
          fromStatusId: applicantId,
          toStatusId: activeId,
          changedBy: AUTH_USER_A,
          reason: 'Application approved',
        },
      });

      // The member references APPLICANT, so only the history row references ACTIVE here.
      await expect(
        prisma.membershipStatus.delete({ where: { id: activeId } }),
      ).rejects.toMatchObject({ code: 'P2003' });
    });

    it('cascades a role deletion to its user_role assignments (junction CASCADE, schema §31)', async () => {
      const throwaway = await prisma.role.create({
        data: { code: 'TEMP_CASCADE', name: 'Temporary' },
      });
      await prisma.userRole.create({
        data: {
          userId: AUTH_USER_B,
          roleId: throwaway.id,
          assignedBy: AUTH_USER_A,
        },
      });

      await prisma.role.delete({ where: { id: throwaway.id } });

      expect(
        await prisma.userRole.count({ where: { roleId: throwaway.id } }),
      ).toBe(0);
    });
  });

  describe('member defaults', () => {
    it('defaults privacy_settings to {} and sets the standard timestamps', async () => {
      const membershipStatusId = await statusId('ACTIVE');
      const member = await prisma.member.create({
        data: {
          slug: 'alan-turing',
          fullName: 'Alan Turing',
          membershipStatusId,
        },
      });

      expect(member.privacySettings).toEqual({});
      expect(member.userId).toBeNull();
      expect(member.deletedAt).toBeNull();
      expect(member.createdAt).toBeInstanceOf(Date);
      expect(member.updatedAt).toBeInstanceOf(Date);
    });

    it('accepts an append-only audit row', async () => {
      const row = await prisma.auditLog.create({
        data: {
          actorUserId: AUTH_USER_A,
          action: 'CREATE',
          entityType: 'member',
          entityId: 'ada-lovelace',
          afterData: { slug: 'ada-lovelace' },
        },
      });
      expect(row.id).toBeTruthy();
      expect(row.createdAt).toBeInstanceOf(Date);
    });
  });
});
