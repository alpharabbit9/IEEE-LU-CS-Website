// Deterministic, idempotent seed for the Phase 02 foundation (plan.md Phase 02, schema.md §7–8).
// Seeds reference data only: the 4 roles, 4 membership statuses and 9 content domains. Permissions
// and role→permission rows are seeded by the phase that introduces each guarded endpoint (RD-10);
// no permissions and no members are seeded here. Re-running must be a no-op (upsert by `code`).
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

export interface SeedCounts {
  roles: number;
  statuses: number;
  domains: number;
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

  return {
    roles: ROLES.length,
    statuses: MEMBERSHIP_STATUSES.length,
    domains: CONTENT_DOMAINS.length,
  };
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
        `${counts.domains} content domains.\n`,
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
