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
 * Only the *first* Super Admin is created here. If a different user already holds SUPER_ADMIN the
 * script refuses; further Super Admins come only through the audited admin-accounts flow (Phase 06).
 * Re-running for the same user changes nothing, and completes a run that stopped half-way.
 */
import { pathToFileURL } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { RoleCode } from '../access-control/role-codes.js';
import {
  AuditAction,
  AuditEntityType,
  AuditSystemSource,
} from '../audit/audit-actions.js';
import { type AuditActor, AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { MembersService } from '../members/members.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nobody assigns the first Super Admin, so the audit rows name the operation, not a person. */
const BOOTSTRAP_ACTOR: AuditActor = {
  system: AuditSystemSource.BOOTSTRAP_SUPER_ADMIN,
};

/** Transaction-scoped Postgres advisory lock: concurrent runs take turns at the final check. */
const BOOTSTRAP_LOCK = 'ieee-lu-cs:bootstrap-super-admin';

/** The bootstrapped member's status (ADR 0005 §4). Status never grants access (schema.md §2.3). */
const BOOTSTRAP_MEMBERSHIP_STATUS = 'ACTIVE';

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

/** A different user already holds SUPER_ADMIN, so this is no longer a bootstrap. */
export class BootstrapRefusedError extends Error {
  constructor() {
    super(
      'A different user already holds SUPER_ADMIN. This script only creates the first Super Admin; ' +
        'add further Super Admins through the admin-accounts flow.',
    );
  }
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

async function anotherUserIsSuperAdmin(
  client: Prisma.TransactionClient,
  roleId: string,
  userId: string,
): Promise<boolean> {
  const others = await client.userRole.count({
    where: { roleId, NOT: { userId } },
  });
  return others > 0;
}

/**
 * Two steps, each atomic with its own audit row (ADR 0005 §4): the member (via `MembersService`, so
 * slug generation and auditing follow the application's own path), then the role assignment. If the
 * run stops between them, the member holds no role and therefore no access, and a re-run finishes
 * the job. Exported so the integration test exercises the real procedure, not a copy of it.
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

  // Fast path: refuse before creating anything. The authoritative check is repeated under the lock.
  if (await anotherUserIsSuperAdmin(prisma, role.id, input.userId)) {
    throw new BootstrapRefusedError();
  }

  const existing = await prisma.member.findFirst({
    where: { userId: input.userId, deletedAt: null },
    select: { slug: true },
  });
  const member =
    existing ??
    (await members.createMember({
      fullName: input.fullName,
      membershipStatusCode: BOOTSTRAP_MEMBERSHIP_STATUS,
      userId: input.userId,
      email: input.email,
      actor: BOOTSTRAP_ACTOR,
    }));

  const roleAssigned = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${BOOTSTRAP_LOCK}))`;
    if (await anotherUserIsSuperAdmin(tx, role.id, input.userId)) {
      throw new BootstrapRefusedError();
    }

    const alreadyAssigned =
      (await tx.userRole.count({
        where: { userId: input.userId, roleId: role.id },
      })) > 0;
    if (alreadyAssigned) return false;

    // `assigned_by` stays NULL: no administrator assigned this role (ADR 0005 §4).
    await tx.userRole.create({
      data: { userId: input.userId, roleId: role.id, assignedBy: null },
    });
    await audit.record(
      {
        actor: BOOTSTRAP_ACTOR,
        action: AuditAction.ROLE_ASSIGN,
        entityType: AuditEntityType.USER_ROLE,
        entityId: `${input.userId}:${role.id}`,
        after: { userId: input.userId, role: RoleCode.SUPER_ADMIN },
      },
      tx,
    );
    return true;
  });

  return {
    slug: member.slug,
    memberCreated: existing === null,
    roleAssigned,
  };
}

async function main(): Promise<void> {
  const input = readInput();
  // Loaded here rather than at the top, so importing this module (as the integration test does)
  // neither validates the environment nor pulls in the whole application.
  const { AppModule } = await import('../app.module.js');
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
