// Deterministic, idempotent seed (plan.md Phase 02, schema.md §7–8). Seeds reference data only: the
// 4 roles, 4 membership statuses, 9 content domains, and the permissions with their role mappings.
// Each permission arrives with the phase that introduces its guarded endpoint (RD-10); no members
// are seeded. Re-running must be a no-op (upsert by `code`, role mappings skip duplicates).
//
// Runnable: `npm run seed` compiles this file (and the generated client) with tsconfig.seed.json
// and runs it, reading DATABASE_URL from the environment / backend/.env. The exported `seed()` is
// also called directly by the integration tests against the test database.

import { pathToFileURL } from 'node:url';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

export const ROLES = [
  { code: 'MEMBER', name: 'Member', description: 'Standard chapter member.' },
  {
    code: 'DEPARTMENT_ADMIN',
    name: 'Department Admin',
    description:
      'Administers only the content domains assigned in admin_scopes.',
  },
  {
    code: 'EXECUTIVE_ADMIN',
    name: 'Executive Admin',
    description:
      'Chapter-wide content and member management; cannot manage admins or Super Admins.',
  },
  {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description:
      'Full administrative control, including admin and role management.',
  },
] as const;

export const MEMBERSHIP_STATUSES = [
  {
    code: 'APPLICANT',
    name: 'Applicant',
    description: 'Has applied to join; not yet an active member.',
    displayOrder: 1,
  },
  {
    code: 'ACTIVE',
    name: 'Active',
    description: 'Current, active chapter member.',
    displayOrder: 2,
  },
  {
    code: 'ALUMNI',
    name: 'Alumni',
    description: 'Former member who has graduated or moved on.',
    displayOrder: 3,
  },
  {
    code: 'INACTIVE',
    name: 'Inactive',
    description: 'Member who is temporarily not active.',
    displayOrder: 4,
  },
] as const;

export const CONTENT_DOMAINS = [
  {
    code: 'EVENTS',
    name: 'Events',
    description: 'Administer the events content domain.',
  },
  {
    code: 'GALLERY',
    name: 'Gallery',
    description: 'Administer the gallery content domain.',
  },
  {
    code: 'POSTS',
    name: 'Posts',
    description: 'Administer the posts content domain.',
  },
  {
    code: 'PROJECTS',
    name: 'Projects',
    description: 'Administer the projects content domain.',
  },
  {
    code: 'ACHIEVEMENTS',
    name: 'Achievements',
    description: 'Administer the achievements content domain.',
  },
  {
    code: 'PUBLICATIONS',
    name: 'Publications',
    description: 'Administer the publications content domain.',
  },
  {
    code: 'SPONSORS',
    name: 'Sponsors',
    description: 'Administer the sponsors content domain.',
  },
  {
    code: 'COLLABORATIONS',
    name: 'Collaborations',
    description: 'Administer the collaborations content domain.',
  },
  {
    code: 'HISTORY',
    name: 'History',
    description: 'Administer the history content domain.',
  },
] as const;

/**
 * Permissions and the roles that hold them, from the prd.md §3.4 matrix. There is no implicit Super
 * Admin bypass, so SUPER_ADMIN is listed wherever it has access (ADR 0005 §5).
 */
export const PERMISSIONS = [
  {
    code: 'admin.manage',
    description:
      'Invite admins, assign and remove admin roles, and set Department Admin sections (Phase 06).',
    roles: ['SUPER_ADMIN'],
  },
  {
    code: 'audit.read',
    description:
      'Read the audit log of administrative changes (Phase 07, ADM-06).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'settings.manage',
    description:
      'Edit website settings and header/footer navigation (Phase 08, ADM-07).',
    roles: ['SUPER_ADMIN'],
  },
] as const;

/**
 * Settings created when missing and never overwritten, so a value a Super Admin edited survives
 * every later seed run (plan.md Phase 08).
 */
export const DEFAULT_SETTINGS = [
  {
    key: 'chapter.name',
    value: 'IEEE Computer Society Leading University Student Branch Chapter',
    description: 'Chapter name shown in the header, footer and page titles.',
  },
] as const;

/**
 * Navigation links to pages that exist. Each later phase adds its own page's item here (RD-11).
 * Created when no item with that location and URL exists; never moved or relabelled afterwards.
 */
export const DEFAULT_NAVIGATION = [
  { location: 'HEADER', label: 'Home', url: '/' },
] as const;

export interface SeedCounts {
  roles: number;
  statuses: number;
  domains: number;
  permissions: number;
}

/**
 * Upserts the foundation reference data. Idempotent: identified by the natural `code` key, so a
 * second run updates in place and never duplicates. Returns the number of rows seeded per table.
 */
export async function seed(prisma: PrismaClient): Promise<SeedCounts> {
  // Upsert by the natural `code` key so re-runs update in place; rows within a table are
  // independent, so they upsert concurrently to keep latency low against a remote database.
  await Promise.all(
    ROLES.map((role) =>
      prisma.role.upsert({
        where: { code: role.code },
        update: { name: role.name, description: role.description },
        create: {
          code: role.code,
          name: role.name,
          description: role.description,
        },
      }),
    ),
  );

  await Promise.all(
    MEMBERSHIP_STATUSES.map((status) =>
      prisma.membershipStatus.upsert({
        where: { code: status.code },
        update: {
          name: status.name,
          description: status.description,
          displayOrder: status.displayOrder,
          isActive: true,
        },
        create: {
          code: status.code,
          name: status.name,
          description: status.description,
          displayOrder: status.displayOrder,
          isActive: true,
        },
      }),
    ),
  );

  await Promise.all(
    CONTENT_DOMAINS.map((domain) =>
      prisma.contentDomain.upsert({
        where: { code: domain.code },
        update: { name: domain.name, description: domain.description },
        create: {
          code: domain.code,
          name: domain.name,
          description: domain.description,
        },
      }),
    ),
  );

  await seedPermissions(prisma);
  await seedSiteDefaults(prisma);

  return {
    roles: ROLES.length,
    statuses: MEMBERSHIP_STATUSES.length,
    domains: CONTENT_DOMAINS.length,
    permissions: PERMISSIONS.length,
  };
}

/**
 * Upserts each permission, then adds any missing role mapping. Existing mappings are kept. Exported
 * for integration suites that empty the permission tables and need only these rows back.
 */
export async function seedPermissions(prisma: PrismaClient): Promise<void> {
  const roleIds = new Map(
    (await prisma.role.findMany({ select: { id: true, code: true } })).map(
      ({ id, code }) => [code, id],
    ),
  );

  for (const permission of PERMISSIONS) {
    const { id: permissionId } = await prisma.permission.upsert({
      where: { code: permission.code },
      update: { description: permission.description },
      create: { code: permission.code, description: permission.description },
      select: { id: true },
    });
    await prisma.rolePermission.createMany({
      data: permission.roles.map((roleCode) => {
        const roleId = roleIds.get(roleCode);
        if (!roleId) throw new Error(`Seed role ${roleCode} is missing.`);
        return { roleId, permissionId };
      }),
      skipDuplicates: true,
    });
  }
}

/** Creates the default settings and navigation items that are missing; edits are never undone. */
export async function seedSiteDefaults(prisma: PrismaClient): Promise<void> {
  for (const setting of DEFAULT_SETTINGS) {
    await prisma.siteSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  for (const item of DEFAULT_NAVIGATION) {
    const existing = await prisma.navigationItem.findFirst({
      where: { location: item.location, url: item.url },
      select: { id: true },
    });
    if (existing) continue;
    const { _max } = await prisma.navigationItem.aggregate({
      where: { location: item.location, parentId: null },
      _max: { displayOrder: true },
    });
    await prisma.navigationItem.create({
      data: {
        ...item,
        displayOrder: _max.displayOrder === null ? 0 : _max.displayOrder + 1,
      },
    });
  }
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    process.stderr.write('DATABASE_URL is not set.\n');
    process.exit(1);
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    const counts = await seed(prisma);
    process.stdout.write(
      `Seed complete: ${counts.roles} roles, ${counts.statuses} membership statuses, ` +
        `${counts.domains} content domains, ${counts.permissions} permissions.\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

// Run only when executed directly (`node dist-seed/prisma/seed.js`), not when imported by a test.
const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error: unknown) => {
    const message =
      error instanceof Error ? (error.stack ?? error.message) : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
