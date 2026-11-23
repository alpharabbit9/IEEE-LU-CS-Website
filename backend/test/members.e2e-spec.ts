import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { AuditSystemSource } from '../src/audit/audit-actions.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { MembersService } from '../src/members/members.service.js';
import {
  assertTestDatabase,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';

// MembersService.createMember (plan.md Phase 03): IA-01 slugs settled by the database, and the
// CREATE audit row in the same transaction (ROLE-03).
const ACTOR = { userId: '33333333-3333-4333-8333-333333333333' };

describe('MembersService.createMember', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let members: MembersService;

  const create = (fullName: string, extra: { email?: string } = {}) =>
    members.createMember({
      fullName,
      membershipStatusCode: 'ACTIVE',
      actor: ACTOR,
      ...extra,
    });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    members = app.get(MembersService);
    await assertTestDatabase(prisma);
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
  });

  describe('slugs (IA-01)', () => {
    it('derives the slug from the name', async () => {
      const member = await create('José María O’Brien');

      expect(member.slug).toBe('jose-maria-o-brien');
    });

    it('appends a numeric suffix on collision and never changes an issued slug', async () => {
      const first = await create('Ada Lovelace');
      const second = await create('Ada Lovelace');
      const third = await create('ada  LOVELACE');

      expect([first.slug, second.slug, third.slug]).toEqual([
        'ada-lovelace',
        'ada-lovelace-2',
        'ada-lovelace-3',
      ]);
      const reread = await prisma.member.findUniqueOrThrow({
        where: { id: first.id },
      });
      expect(reread.slug).toBe('ada-lovelace');
    });

    it('gives concurrent members with the same name distinct slugs', async () => {
      const created = await Promise.all(
        Array.from({ length: 5 }, () => create('Grace Hopper')),
      );

      expect(created.map((member) => member.slug).sort()).toEqual([
        'grace-hopper',
        'grace-hopper-2',
        'grace-hopper-3',
        'grace-hopper-4',
        'grace-hopper-5',
      ]);
    });
  });

  describe('auditing (ROLE-03)', () => {
    it('writes a CREATE row naming the actor, without private fields', async () => {
      const member = await create('Alan Turing', {
        email: 'alan.private@example.org',
      });

      const rows = await prisma.auditLog.findMany({
        where: { entityId: member.id },
      });
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        actorUserId: ACTOR.userId,
        action: 'CREATE',
        entityType: 'member',
        afterData: {
          slug: 'alan-turing',
          fullName: 'Alan Turing',
          membershipStatus: 'ACTIVE',
        },
      });
      expect(JSON.stringify(rows[0].afterData)).not.toContain(
        'alan.private@example.org',
      );
    });

    it('records a system operation with a NULL actor and its source', async () => {
      const member = await members.createMember({
        fullName: 'System Created',
        membershipStatusCode: 'ACTIVE',
        actor: { system: AuditSystemSource.BOOTSTRAP_SUPER_ADMIN },
      });

      const row = await prisma.auditLog.findFirstOrThrow({
        where: { entityId: member.id },
      });
      expect(row.actorUserId).toBeNull();
      expect(row.afterData).toMatchObject({
        slug: 'system-created',
        source: 'bootstrap-super-admin',
      });
    });

    it('rolls the member back when its audit row cannot be written', async () => {
      await expect(
        members.createMember({
          fullName: 'Never Saved',
          membershipStatusCode: 'ACTIVE',
          // Not a UUID, so the audit insert fails inside the transaction.
          actor: { userId: 'not-a-uuid' },
        }),
      ).rejects.toThrow();

      expect(await prisma.member.count()).toBe(0);
      expect(await prisma.auditLog.count()).toBe(0);
    });
  });
});
