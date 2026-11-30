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
import { AuditService } from '../src/audit/audit.service.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { MembersService } from '../src/members/members.service.js';
import {
  type BootstrapDependencies,
  BootstrapRefusedError,
  bootstrapSuperAdmin,
} from '../src/scripts/bootstrap-super-admin.js';
import {
  assertTestDatabase,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';

// The first-Super-Admin bootstrap (RD-13, ADR 0005 §4): no hardcoded identity, idempotent for the
// same user, refuses a second different Super Admin, and audits as a system operation.
describe('bootstrap:super-admin', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let deps: BootstrapDependencies;

  const input = (name = 'Chapter Chair') => ({
    userId: randomUUID(),
    fullName: name,
    email: `${randomUUID()}@example.org`,
  });

  const superAdminHolders = async () => {
    const rows = await prisma.userRole.findMany({
      where: { role: { code: 'SUPER_ADMIN' } },
      select: { userId: true, assignedBy: true },
    });
    return rows;
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    deps = {
      prisma,
      members: app.get(MembersService),
      audit: app.get(AuditService),
    };
    await assertTestDatabase(prisma);
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
  });

  it('creates the member and assigns SUPER_ADMIN on the first run', async () => {
    const chair = input();

    const result = await bootstrapSuperAdmin(deps, chair);

    expect(result).toEqual({
      slug: 'chapter-chair',
      memberCreated: true,
      roleAssigned: true,
    });
    const member = await prisma.member.findUniqueOrThrow({
      where: { userId: chair.userId },
      include: { membershipStatus: true },
    });
    expect(member.email).toBe(chair.email);
    expect(member.membershipStatus.code).toBe('ACTIVE');
    expect(await superAdminHolders()).toEqual([
      { userId: chair.userId, assignedBy: null },
    ]);
  });

  it('audits both steps as a system operation, not as the new admin', async () => {
    const chair = input();
    await bootstrapSuperAdmin(deps, chair);

    const rows = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        actorUserId: true,
        action: true,
        entityType: true,
        afterData: true,
      },
    });
    expect(rows.map(({ action, entityType }) => [action, entityType])).toEqual([
      ['CREATE', 'member'],
      ['ROLE_ASSIGN', 'user_role'],
    ]);
    for (const row of rows) {
      expect(row.actorUserId).toBeNull();
      expect(row.afterData).toMatchObject({ source: 'bootstrap-super-admin' });
    }
    expect(rows[1].afterData).toMatchObject({
      userId: chair.userId,
      role: 'SUPER_ADMIN',
    });
  });

  it('changes nothing when re-run for the same user', async () => {
    const chair = input();
    await bootstrapSuperAdmin(deps, chair);
    const counts = async () => [
      await prisma.member.count(),
      await prisma.userRole.count(),
      await prisma.auditLog.count(),
    ];
    const before = await counts();

    const result = await bootstrapSuperAdmin(deps, chair);

    expect(result).toEqual({
      slug: 'chapter-chair',
      memberCreated: false,
      roleAssigned: false,
    });
    expect(await counts()).toEqual(before);
  });

  it('finishes a run that stopped after creating the member', async () => {
    const chair = input();
    await deps.members.createMember({
      fullName: chair.fullName,
      membershipStatusCode: 'ACTIVE',
      userId: chair.userId,
      email: chair.email,
      actor: { system: 'bootstrap-super-admin' },
    });

    const result = await bootstrapSuperAdmin(deps, chair);

    expect(result).toMatchObject({ memberCreated: false, roleAssigned: true });
    expect(await prisma.member.count()).toBe(1);
    expect(await superAdminHolders()).toEqual([
      { userId: chair.userId, assignedBy: null },
    ]);
  });

  it('refuses a different user once a Super Admin exists, and writes nothing', async () => {
    const chair = input();
    await bootstrapSuperAdmin(deps, chair);
    const auditRows = await prisma.auditLog.count();

    const intruder = input('Second Person');
    await expect(bootstrapSuperAdmin(deps, intruder)).rejects.toBeInstanceOf(
      BootstrapRefusedError,
    );

    expect(
      await prisma.member.count({ where: { userId: intruder.userId } }),
    ).toBe(0);
    expect(await superAdminHolders()).toEqual([
      { userId: chair.userId, assignedBy: null },
    ]);
    expect(await prisma.auditLog.count()).toBe(auditRows);
  });

  it('lets exactly one of two concurrent different-user runs become Super Admin', async () => {
    const first = input('First Operator');
    const second = input('Second Operator');

    const outcomes = await Promise.allSettled([
      bootstrapSuperAdmin(deps, first),
      bootstrapSuperAdmin(deps, second),
    ]);

    const fulfilled = outcomes.filter(
      (outcome) => outcome.status === 'fulfilled',
    );
    const rejected = outcomes.filter(
      (outcome): outcome is PromiseRejectedResult =>
        outcome.status === 'rejected',
    );
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(BootstrapRefusedError);

    expect(await superAdminHolders()).toHaveLength(1);
    expect(
      await prisma.auditLog.count({ where: { action: 'ROLE_ASSIGN' } }),
    ).toBe(1);
  });
});
