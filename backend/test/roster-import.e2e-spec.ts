import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/common/database/prisma.service.js';
import { MembersService } from '../src/members/members.service.js';
import { importRoster, parseRoster } from '../src/scripts/import-roster.js';
import {
  assertTestDatabase,
  truncateMutableTables,
} from './helpers/access-fixtures.js';
import { createTestApp } from './helpers/create-test-app.js';

// Roster import (ADR 0006 §2). Synthetic entries only: the real roster file never enters a test.
const ROSTER = [
  { name: 'Ada  Example', ieeeId: 'LM90001', membershipStatus: 'member' },
  { name: 'Ben Example', ieeeId: '100000001', membershipStatus: 'member' },
];

describe('Roster import', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let run: (raw: unknown) => ReturnType<typeof importRoster>;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await assertTestDatabase(prisma);
    const deps = { prisma, members: app.get(MembersService) };
    run = (raw) => importRoster(deps, parseRoster(raw));
  });

  beforeEach(async () => {
    await truncateMutableTables(prisma);
  });

  afterAll(async () => {
    await truncateMutableTables(prisma);
    await app.close();
  });

  it('creates ACTIVE members with a normalised IEEE ID and no account', async () => {
    expect(await run(ROSTER)).toEqual({ created: 2, alreadyPresent: 0 });

    const members = await prisma.member.findMany({
      orderBy: { fullName: 'asc' },
      select: {
        fullName: true,
        ieeeId: true,
        userId: true,
        slug: true,
        membershipStatus: { select: { code: true } },
      },
    });
    expect(members).toEqual([
      {
        fullName: 'Ada Example',
        ieeeId: 'lm90001',
        userId: null,
        slug: 'ada-example',
        membershipStatus: { code: 'ACTIVE' },
      },
      {
        fullName: 'Ben Example',
        ieeeId: '100000001',
        userId: null,
        slug: 'ben-example',
        membershipStatus: { code: 'ACTIVE' },
      },
    ]);
  });

  it('audits each created member as the roster-import system operation', async () => {
    await run(ROSTER);
    const audit = await prisma.auditLog.findMany();
    expect(audit).toHaveLength(2);
    for (const row of audit) {
      expect(row.actorUserId).toBeNull();
      expect(row.action).toBe('CREATE');
      expect(row.afterData).toMatchObject({ source: 'roster-import' });
    }
  });

  it('is idempotent and adds only new IEEE IDs on a re-run', async () => {
    await run(ROSTER);
    const updated = [
      ...ROSTER,
      { name: 'Cy Example', ieeeId: 'lm90003', membershipStatus: 'member' },
    ];
    expect(await run(updated)).toEqual({ created: 1, alreadyPresent: 2 });
    expect(await prisma.member.count()).toBe(3);
  });

  it('rejects the whole file when any entry is invalid, and writes nothing', async () => {
    const bad = [
      ...ROSTER,
      { name: '', ieeeId: 'lm90004', membershipStatus: 'member' },
      { name: 'Dee Example', ieeeId: 'lm90001', membershipStatus: 'member' },
      { name: 'Eve Example', ieeeId: 'lm 90005', membershipStatus: 'alumni' },
    ];
    expect(() => parseRoster(bad)).toThrow(
      /entry 3: "name" is missing[\s\S]*entry 4: IEEE ID lm90001 appears more than once[\s\S]*entry 5: "ieeeId"[\s\S]*entry 5: unknown "membershipStatus"/,
    );
    expect(() => parseRoster({ entries: [] })).toThrow(/JSON array/);
    expect(await prisma.member.count()).toBe(0);
  });

  it('reports problems without printing names', () => {
    let message = '';
    try {
      parseRoster([
        { name: 'Secret Person', ieeeId: '', membershipStatus: 'x' },
      ]);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/entry 1/);
    expect(message).not.toContain('Secret');
  });
});
