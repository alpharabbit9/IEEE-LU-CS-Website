import { randomUUID } from 'node:crypto';
import type { PrismaService } from '../../src/common/database/prisma.service.js';

export interface TestUser {
  /** Supabase auth user id — what a token's `sub` carries. */
  userId: string;
  memberId: string;
  slug: string;
}

export interface TestUserOptions {
  fullName: string;
  slug: string;
  roles?: readonly string[];
  /** `content_domains.code` values for a Department Admin (ROLE-02). */
  scopes?: readonly string[];
  membershipStatus?: string;
  /** Private columns (ADR 0004); set them to prove they never reach a response. */
  email?: string;
  phone?: string;
  studentId?: string;
  ieeeId?: string;
  /** Soft-deleted members must lose access (ADR 0005 §8). */
  deleted?: boolean;
}

/** Creates a member plus their role assignments and admin scopes, exactly as the tables model it. */
export async function createTestUser(
  prisma: PrismaService,
  options: TestUserOptions,
): Promise<TestUser> {
  const userId = randomUUID();
  const status = await prisma.membershipStatus.findUniqueOrThrow({
    where: { code: options.membershipStatus ?? 'ACTIVE' },
    select: { id: true },
  });

  const member = await prisma.member.create({
    data: {
      userId,
      slug: options.slug,
      fullName: options.fullName,
      membershipStatusId: status.id,
      email: options.email ?? null,
      phone: options.phone ?? null,
      studentId: options.studentId ?? null,
      ieeeId: options.ieeeId ?? null,
      deletedAt: options.deleted ? new Date() : null,
    },
    select: { id: true, slug: true },
  });

  for (const code of options.roles ?? []) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { code },
      select: { id: true },
    });
    await prisma.userRole.create({ data: { userId, roleId: role.id } });
  }

  for (const code of options.scopes ?? []) {
    const domain = await prisma.contentDomain.findUniqueOrThrow({
      where: { code },
      select: { id: true },
    });
    await prisma.adminScope.create({ data: { userId, domainId: domain.id } });
  }

  return { userId, memberId: member.id, slug: member.slug };
}

/**
 * Creates a permission and maps it to roles. Phase 03 seeds no permissions (RD-10), so the
 * guarded test routes bring their own — which is also how a later phase will seed real ones.
 */
export async function grantPermission(
  prisma: PrismaService,
  code: string,
  roleCodes: readonly string[],
): Promise<void> {
  const permission = await prisma.permission.create({
    data: { code },
    select: { id: true },
  });

  for (const roleCode of roleCodes) {
    const role = await prisma.role.findUniqueOrThrow({
      where: { code: roleCode },
      select: { id: true },
    });
    await prisma.rolePermission.create({
      data: { roleId: role.id, permissionId: permission.id },
    });
  }
}

/** Everything a test may write. The seeded reference tables are left intact. */
export const MUTABLE_TABLES = [
  'notifications',
  'submission_status_history',
  'submissions',
  'achievements',
  'project_tags',
  'project_members',
  'projects',
  'publication_authors',
  'publications',
  'post_tags',
  'posts',
  'tags',
  'positions',
  'position_titles',
  'teams',
  'sessions',
  'event_participations',
  'event_registrations',
  'event_registration_fields',
  'history_entries',
  'gallery_items',
  'gallery_albums',
  'event_speakers',
  'event_partners',
  'events',
  'applications',
  'contact_messages',
  'partners',
  'navigation_items',
  'site_settings',
  'audit_logs',
  'membership_status_history',
  'role_permissions',
  'permissions',
  'user_roles',
  'admin_scopes',
  'member_links',
  'members',
] as const;

export async function truncateMutableTables(
  prisma: PrismaService,
): Promise<void> {
  const tables = MUTABLE_TABLES.map((table) => `"${table}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE`);
}

/** Refuses to touch anything but the dedicated test database. */
export async function assertTestDatabase(prisma: PrismaService): Promise<void> {
  const [{ db }] = await prisma.$queryRaw<{ db: string }[]>`
    SELECT current_database() AS db
  `;
  if (db !== 'ieee_lu_cs_test') {
    throw new Error(
      `Refusing to run: connected to "${db}", expected "ieee_lu_cs_test". Configure backend/.env.test.`,
    );
  }
}
