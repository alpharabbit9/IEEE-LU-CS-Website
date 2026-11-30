import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import {
  AuditAction,
  AuditEntityType,
  AuditSystemSource,
} from '../src/audit/audit-actions.js';
import { AuditService } from '../src/audit/audit.service.js';
import { PrismaService } from '../src/common/database/prisma.service.js';
import {
  assertTestDatabase,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';

// AuditService (plan.md Phase 03, ROLE-03, schema.md §23): append-only, usable inside a transaction,
// and honest about who acted (ADR 0005 §4).
const ACTOR = '44444444-4444-4444-8444-444444444444';

describe('AuditService', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let audit: AuditService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    audit = app.get(AuditService);
    await assertTestDatabase(prisma);
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
  });

  it('appends a row with actor, action, entity and before/after payloads', async () => {
    await audit.record({
      actor: { userId: ACTOR },
      action: AuditAction.STATUS_CHANGE,
      entityType: AuditEntityType.MEMBER,
      entityId: 'member-1',
      before: { status: 'ACTIVE' },
      after: { status: 'ALUMNI' },
    });

    const rows = await prisma.auditLog.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorUserId: ACTOR,
      action: 'STATUS_CHANGE',
      entityType: 'member',
      entityId: 'member-1',
      beforeData: { status: 'ACTIVE' },
      afterData: { status: 'ALUMNI' },
    });
    expect(rows[0].createdAt).toBeInstanceOf(Date);
  });

  it('leaves no row when the surrounding transaction rolls back', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await audit.record(
          {
            actor: { userId: ACTOR },
            action: AuditAction.DELETE,
            entityType: AuditEntityType.MEMBER,
            entityId: 'member-2',
          },
          tx,
        );
        throw new Error('the change itself failed');
      }),
    ).rejects.toThrow('the change itself failed');

    expect(await prisma.auditLog.count()).toBe(0);
  });

  it('records a system operation with a NULL actor and names it in after_data.source', async () => {
    await audit.record({
      actor: { system: AuditSystemSource.BOOTSTRAP_SUPER_ADMIN },
      action: AuditAction.ROLE_ASSIGN,
      entityType: AuditEntityType.USER_ROLE,
      entityId: 'user:role',
      after: { role: 'SUPER_ADMIN' },
    });

    const row = await prisma.auditLog.findFirstOrThrow();
    expect(row.actorUserId).toBeNull();
    expect(row.afterData).toEqual({
      role: 'SUPER_ADMIN',
      source: 'bootstrap-super-admin',
    });
  });

  it('offers no way to change or remove audit rows', () => {
    const methods = Object.getOwnPropertyNames(AuditService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods).toEqual(['record']);
  });
});
