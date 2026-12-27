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
    code: 'application.read',
    description: 'Read applications to join (Phase 14, APP-02).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'application.review',
    description:
      'Start the review of an application, approve or reject it (Phase 14, APP-03).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'audit.read',
    description:
      'Read the audit log of administrative changes (Phase 07, ADM-06).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'contact.manage',
    description:
      'Read contact form messages and mark them handled (Phase 13, CON-02).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.archive',
    description: 'Archive events and restore them (Phase 20).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.category.manage',
    description:
      'Add, rename, order and retire event categories (Phase 20, EVT-03).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.create',
    description: 'Add events (Phase 20).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'certificate.issue',
    description:
      'See all certificates and issue them, one or many at once (Phase 30, CER-01, CER-09).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'certificate.revoke',
    description: 'Declare a certificate invalid (Phase 30, CER-07).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'position.manage',
    description:
      'Manage sessions, teams, position titles and who holds which position (Phase 25, MEM-17).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'submission.review',
    description:
      'Review, edit, return and reject what members submit (Phase 28, SUB-05, SUB-07).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'achievement.publish',
    description:
      'Approve achievements, record official ones, and take them off the site (Phase 28).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.participation.manage',
    description:
      'Confirm who took part in an event and in what role (Phase 24, EVT-18..23).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.publish',
    description: 'Publish events and take them back to draft (Phase 20).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.read',
    description: 'Read events in the dashboard, drafts included (Phase 20).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.registration.read',
    description:
      'Read and export who registered for an event (Phase 22, EVT-17).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'event.update',
    description:
      'Edit events, their speakers, partners, banner and report (Phase 20).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'member.manage',
    description:
      'Create members, change their status, remove and restore them (Phase 17).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'gallery.manage',
    description:
      'Add albums, photos and videos, edit and remove them (Phase 37, GAL-05).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'history.manage',
    description:
      'Add, edit and remove entries of the history timeline (Phase 39, HIS-04).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'member.read',
    description: 'Read full member records (Phase 17).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'member.update',
    description: 'Edit the details and photo of a member (Phase 17).',
    roles: ['EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'partner.manage',
    description:
      'Add, edit, archive and remove sponsors and collaborations (Phase 11, SPO-01).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'post.publish',
    description:
      'Approve posts, take them off the site and put them back (Phase 33).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'project.publish',
    description:
      'Approve projects, take them off the site and put them back (Phase 35).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'publication.publish',
    description:
      'Approve publications and take them off the site; allow their PDF (Phase 36).',
    roles: ['DEPARTMENT_ADMIN', 'EXECUTIVE_ADMIN', 'SUPER_ADMIN'],
  },
  {
    code: 'settings.manage',
    description:
      'Edit website settings and header/footer navigation (Phase 08, ADM-07).',
    roles: ['SUPER_ADMIN'],
  },
] as const;

/** schema.md §10.1. Created when missing; an admin's later edits survive every seed run (EVT-03). */
export const EVENT_CATEGORIES = [
  'Workshop',
  'Seminar',
  'Competition',
  'Hackathon',
  'Conference',
  'Webinar',
  'Training',
  'Community Activity',
  'Social Event',
  'Orientation',
  'Research Event',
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
export const DEFAULT_NAVIGATION: readonly {
  location: 'HEADER' | 'FOOTER';
  label: string;
  url: string;
  /** Top-level heading the link sits under, created when the link first needs it. */
  under?: string;
  /** Address of the top-level link it goes in front of (prd.md §4.1); otherwise before "More". */
  before?: string;
}[] = [
  { location: 'HEADER', label: 'Home', url: '/' },
  { location: 'HEADER', label: 'About', url: '/about' },
  { location: 'HEADER', label: 'Members', url: '/members' },
  {
    location: 'HEADER',
    label: 'Events',
    url: '/events',
    before: '/members',
  },
  {
    location: 'HEADER',
    label: 'Gallery',
    url: '/gallery',
    before: '/members',
  },
  { location: 'HEADER', label: 'Team', url: '/team', under: 'More' },
  { location: 'HEADER', label: 'Sponsors', url: '/sponsors', under: 'More' },
  {
    location: 'HEADER',
    label: 'Collaborations',
    url: '/collaborations',
    under: 'More',
  },
  {
    location: 'HEADER',
    label: 'Achievements',
    url: '/achievements',
    under: 'More',
  },
  {
    location: 'HEADER',
    label: 'Innovations',
    url: '/innovations',
    under: 'More',
  },
  {
    location: 'HEADER',
    label: 'Publications',
    url: '/publications',
    under: 'More',
  },
  { location: 'HEADER', label: 'History', url: '/history', under: 'More' },
  { location: 'HEADER', label: 'Contact', url: '/contact', under: 'More' },
  { location: 'HEADER', label: 'Join Us', url: '/join', under: 'More' },
  { location: 'FOOTER', label: 'About', url: '/about', under: 'Chapter' },
  { location: 'FOOTER', label: 'History', url: '/history', under: 'Chapter' },
  { location: 'FOOTER', label: 'Contact', url: '/contact', under: 'Chapter' },
  { location: 'FOOTER', label: 'Members', url: '/members', under: 'Chapter' },
  { location: 'FOOTER', label: 'Team', url: '/team', under: 'Chapter' },
  { location: 'FOOTER', label: 'Alumni', url: '/alumni', under: 'Chapter' },
  { location: 'FOOTER', label: 'Events', url: '/events', under: 'Explore' },
  {
    location: 'FOOTER',
    label: 'Achievements',
    url: '/achievements',
    under: 'Explore',
  },
  { location: 'FOOTER', label: 'Gallery', url: '/gallery', under: 'Explore' },
  { location: 'FOOTER', label: 'Posts', url: '/posts', under: 'Explore' },
  {
    location: 'FOOTER',
    label: 'Innovations',
    url: '/innovations',
    under: 'Explore',
  },
  {
    location: 'FOOTER',
    label: 'Publications',
    url: '/publications',
    under: 'Explore',
  },
  {
    location: 'FOOTER',
    label: 'Sponsors',
    url: '/sponsors',
    under: 'Community',
  },
  {
    location: 'FOOTER',
    label: 'Collaborations',
    url: '/collaborations',
    under: 'Community',
  },
  {
    location: 'FOOTER',
    label: 'Verify a certificate',
    url: '/verify',
    under: 'Explore',
  },
  { location: 'FOOTER', label: 'Join Us', url: '/join', under: 'Community' },
];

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
  await seedEventCategories(prisma);
  await seedAchievementCategories(prisma);
  await seedPostTypes(prisma);
  await seedProjectCategories(prisma);
  await seedPublicationTypes(prisma);
  await seedParticipationRoles(prisma);
  await seedOrganization(prisma);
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
/** Name and row on the committee page, in order (schema.md §9.3; NC-10 examples, ADR 0026 §3). */
const POSITION_TITLES = [
  ['Chairperson', 1],
  ['Vice Chairperson', 2],
  ['General Secretary', 2],
  ['Treasurer', 2],
  ['Technical Secretary', 3],
  ['Media Secretary', 3],
  ['Research Secretary', 3],
  ['Executive Member', 4],
] as const;
const TEAMS = ['Technical', 'Creative', 'Research', 'Media', 'Events'];

/**
 * A first set to start from. Only into empty tables: an admin may rename or delete these, and a
 * later seed must not bring them back.
 */
export async function seedOrganization(prisma: PrismaClient): Promise<void> {
  const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
  if ((await prisma.positionTitle.count()) === 0) {
    await prisma.positionTitle.createMany({
      data: POSITION_TITLES.map(([name, level], displayOrder) => ({
        name,
        slug: slug(name),
        level,
        displayOrder,
      })),
    });
  }
  if ((await prisma.team.count()) === 0) {
    await prisma.team.createMany({
      data: TEAMS.map((name, displayOrder) => ({
        name,
        slug: slug(name),
        displayOrder,
      })),
    });
  }
}

const PARTICIPATION_ROLES = [
  ['PARTICIPANT', 'Participant', 'Attended the event.'],
  ['VOLUNTEER', 'Volunteer', 'Helped during the event.'],
  ['ORGANIZER', 'Organizer', 'Planned and ran the event.'],
  ['SPEAKER', 'Speaker', 'Gave a talk or a session.'],
  ['MENTOR', 'Mentor', 'Guided participants or teams.'],
  ['JUDGE', 'Judge', 'Judged a competition.'],
] as const;

/** schema.md §10.5. Rows an admin changed are left alone. */
export async function seedParticipationRoles(
  prisma: PrismaClient,
): Promise<void> {
  await prisma.eventParticipationRole.createMany({
    data: PARTICIPATION_ROLES.map(([code, name, description], order) => ({
      code,
      name,
      description,
      displayOrder: order,
    })),
    skipDuplicates: true,
  });
}

const ACHIEVEMENT_CATEGORIES = [
  'Competition Win',
  'Hackathon',
  'Award',
  'Scholarship',
  'Publication',
  'Certification',
  'Conference Presentation',
  'Research',
  'Chapter Award',
  'External Achievement',
];

/** ACH-01, schema.md §12.1. */
export async function seedAchievementCategories(
  prisma: PrismaClient,
): Promise<void> {
  await prisma.achievementCategory.createMany({
    data: ACHIEVEMENT_CATEGORIES.map((name, displayOrder) => ({
      name,
      slug: name.toLowerCase().replaceAll(' ', '-'),
      displayOrder,
    })),
    skipDuplicates: true,
  });
}

/** POST-01, schema.md §14.1. */
const POST_TYPES = [
  ['TECHNICAL_ARTICLE', 'Technical article'],
  ['PROJECT_SHOWCASE', 'Project showcase'],
  ['RESEARCH_SUMMARY', 'Research summary'],
  ['EXPERIENCE', 'Experience'],
  ['EVENT_REPORT', 'Event report'],
  ['OPINION', 'Opinion'],
  ['LEARNING_RESOURCE', 'Learning resource'],
] as const;

export async function seedPostTypes(prisma: PrismaClient): Promise<void> {
  await prisma.postType.createMany({
    data: POST_TYPES.map(([code, name]) => ({ code, name })),
    skipDuplicates: true,
  });
}

/** INN-01, schema.md §11.1. */
const PROJECT_CATEGORIES = [
  ['ai-ml', 'AI/ML'],
  ['software', 'Software'],
  ['hardware', 'Hardware'],
  ['research', 'Research'],
  ['startup', 'Startup'],
  ['other', 'Other'],
] as const;

export async function seedProjectCategories(
  prisma: PrismaClient,
): Promise<void> {
  await prisma.projectCategory.createMany({
    data: PROJECT_CATEGORIES.map(([slug, name], index) => ({
      slug,
      name,
      displayOrder: index,
    })),
    skipDuplicates: true,
  });
}

/** PUB-01, schema.md §13.1. */
const PUBLICATION_TYPES = [
  ['JOURNAL', 'Journal article'],
  ['CONFERENCE', 'Conference paper'],
  ['PREPRINT', 'Preprint'],
  ['POSTER', 'Poster'],
  ['THESIS', 'Thesis'],
] as const;

export async function seedPublicationTypes(
  prisma: PrismaClient,
): Promise<void> {
  await prisma.publicationType.createMany({
    data: PUBLICATION_TYPES.map(([code, name]) => ({ code, name })),
    skipDuplicates: true,
  });
}

export async function seedEventCategories(prisma: PrismaClient): Promise<void> {
  await prisma.eventCategory.createMany({
    data: EVENT_CATEGORIES.map((name, displayOrder) => ({
      name,
      slug: name.toLowerCase().replaceAll(' ', '-'),
      displayOrder,
    })),
    skipDuplicates: true,
  });
}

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
    const parentId = item.under
      ? await headingId(prisma, item.location, item.under)
      : null;
    await prisma.navigationItem.create({
      data: {
        location: item.location,
        label: item.label,
        url: item.url,
        parentId,
        displayOrder: item.under
          ? await nextOrder(prisma, item.location, parentId)
          : await makeRoom(prisma, item.location, item.before),
      },
    });
  }
}

/**
 * "More" stays last (prd.md §4.1): a new top-level link takes the place of the link it goes in front
 * of, or of "More", and what follows moves one along. The order an admin chose is kept.
 */
async function makeRoom(
  prisma: PrismaClient,
  location: 'HEADER' | 'FOOTER',
  before?: string,
): Promise<number> {
  const topLevel = { location, parentId: null };
  const next =
    (before &&
      (await prisma.navigationItem.findFirst({
        where: { ...topLevel, url: before },
        select: { displayOrder: true },
      }))) ||
    (await prisma.navigationItem.findFirst({
      where: { ...topLevel, label: 'More' },
      select: { displayOrder: true },
    }));
  if (!next) return nextOrder(prisma, location, null);
  await prisma.navigationItem.updateMany({
    where: { ...topLevel, displayOrder: { gte: next.displayOrder } },
    data: { displayOrder: { increment: 1 } },
  });
  return next.displayOrder;
}

async function headingId(
  prisma: PrismaClient,
  location: 'HEADER' | 'FOOTER',
  label: string,
): Promise<string> {
  const existing = await prisma.navigationItem.findFirst({
    where: { location, label, parentId: null },
    select: { id: true },
  });
  if (existing) return existing.id;
  const { id } = await prisma.navigationItem.create({
    data: {
      location,
      label,
      displayOrder: await nextOrder(prisma, location, null),
    },
    select: { id: true },
  });
  return id;
}

async function nextOrder(
  prisma: PrismaClient,
  location: 'HEADER' | 'FOOTER',
  parentId: string | null,
): Promise<number> {
  const { _max } = await prisma.navigationItem.aggregate({
    where: { location, parentId },
    _max: { displayOrder: true },
  });
  return _max.displayOrder === null ? 0 : _max.displayOrder + 1;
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
