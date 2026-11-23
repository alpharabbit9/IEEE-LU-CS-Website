/**
 * Creates the first Super Admin (RD-13, ADR 0005 §4).
 *
 *   npm run build && npm run bootstrap:super-admin
 *
 * Reads the Supabase auth user id from the environment — never a hardcoded admin email
 * (TechStack.md rule 9) — and never calls the Supabase admin API; invites arrive in Phase 06.
 * Create the user by hand in the Supabase dashboard first, then paste its id into
 * BOOTSTRAP_SUPER_ADMIN_USER_ID.
 *
 * Idempotent: running it again reports what already exists and changes nothing.
 */
import { pathToFileURL } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { RoleCode } from '../access-control/role-codes.js';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { MembersService } from '../members/members.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface BootstrapInput {
  userId: string;
  fullName: string;
  email: string;
}

export interface BootstrapDependencies {
  prisma: PrismaService;
  members: MembersService;
  audit: AuditService;
}

export interface BootstrapResult {
  slug: string;
  memberCreated: boolean;
  roleAssigned: boolean;
}

function readInput(): BootstrapInput {
  const userId = process.env.BOOTSTRAP_SUPER_ADMIN_USER_ID?.trim() ?? '';
  const fullName = process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim() ?? '';
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim() ?? '';

  const problems: string[] = [];
  if (!UUID_PATTERN.test(userId)) {
    problems.push(
      'BOOTSTRAP_SUPER_ADMIN_USER_ID must be the Supabase auth user UUID.',
    );
  }
  if (!fullName) problems.push('BOOTSTRAP_SUPER_ADMIN_NAME must be set.');
  if (!email) problems.push('BOOTSTRAP_SUPER_ADMIN_EMAIL must be set.');
  if (problems.length > 0) {
    throw new Error(
      `Cannot bootstrap the Super Admin:\n${problems.map((line) => `  - ${line}`).join('\n')}`,
    );
  }

  return { userId, fullName, email };
}

/**
 * Idempotent on both halves: an existing member is reused rather than duplicated, and the role is
 * assigned only when it is missing. Exported so the integration test exercises the real procedure
 * instead of a copy of it.
 */
export async function bootstrapSuperAdmin(
  { prisma, members, audit }: BootstrapDependencies,
  input: BootstrapInput,
): Promise<BootstrapResult> {
  const role = await prisma.role.findUnique({
    where: { code: RoleCode.SUPER_ADMIN },
    select: { id: true },
  });
  if (!role) {
    throw new Error(
      `The ${RoleCode.SUPER_ADMIN} role is missing. Run "npm run seed" first.`,
    );
  }

  const existing = await prisma.member.findFirst({
    where: { userId: input.userId, deletedAt: null },
    select: { slug: true },
  });

  // The first Super Admin has no prior administrator, so they are their own audit actor.
  const member =
    existing ??
    (await members.createMember({
      fullName: input.fullName,
      membershipStatusCode: 'ACTIVE',
      userId: input.userId,
      email: input.email,
      actorUserId: input.userId,
    }));

  const alreadyAssigned =
    (await prisma.userRole.count({
      where: { userId: input.userId, roleId: role.id },
    })) > 0;

  if (!alreadyAssigned) {
    await prisma.$transaction(async (tx) => {
      await tx.userRole.create({
        data: { userId: input.userId, roleId: role.id },
      });
      await audit.record(
        {
          actorUserId: input.userId,
          action: AuditAction.ROLE_ASSIGN,
          entityType: AuditEntityType.USER_ROLE,
          entityId: `${input.userId}:${role.id}`,
          after: { role: RoleCode.SUPER_ADMIN, reason: 'bootstrap' },
        },
        tx,
      );
    });
  }

  return {
    slug: member.slug,
    memberCreated: existing === null,
    roleAssigned: !alreadyAssigned,
  };
}

async function main(): Promise<void> {
  const input = readInput();
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const result = await bootstrapSuperAdmin(
      {
        prisma: app.get(PrismaService),
        members: app.get(MembersService),
        audit: app.get(AuditService),
      },
      input,
    );

    process.stdout.write(
      `Super Admin ready: member ${result.slug} ` +
        `(${result.memberCreated ? 'created' : 'already existed'}), ` +
        `${RoleCode.SUPER_ADMIN} ${result.roleAssigned ? 'assigned' : 'already assigned'}.\n`,
    );
  } finally {
    await app.close();
  }
}

// Run only when executed directly, so importing this module in a test does not start Nest.
const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
