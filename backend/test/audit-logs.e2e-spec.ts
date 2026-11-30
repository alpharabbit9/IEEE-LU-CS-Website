import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Audit log viewer (plan.md Phase 07, ADM-06, ADM-01, ROLE-03): read access, filters, stable
// pagination, readable summaries and redaction of private data.
const AUDIT = '/api/v1/admin/audit-logs';
const ACCOUNTS = '/api/v1/admin/accounts';

interface Entry {
  id: string;
  action: string;
  entityType: string;
  actor: { kind: string; name: string };
  subject: { name: string } | null;
  via: string | null;
  changes: {
    field: string;
    before: string | null;
    after: string | null;
    redacted: boolean;
  }[];
}

describe('Audit log: /api/v1/admin/audit-logs', () => {
  let h: AdminHarness;
  let superAdmin: TestUser;
  let executive: TestUser;

  const user = async (
    fullName: string,
    slug: string,
    roles: string[],
    extra: { scopes?: string[]; email?: string; phone?: string } = {},
  ): Promise<TestUser> => {
    const created = await createTestUser(h.prisma, {
      fullName,
      slug,
      roles,
      ...extra,
    });
    await h.signIn(created);
    return created;
  };

  /** Writes a row the way `AuditService` does, at a chosen time. */
  const row = (data: {
    actorUserId: string | null;
    action: string;
    entityType: string;
    entityId: string;
    beforeData?: object;
    afterData?: object;
    createdAt?: Date;
  }) => h.prisma.auditLog.create({ data });

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    superAdmin = await user('Sam Super', 'sam-super', [
      'MEMBER',
      'SUPER_ADMIN',
    ]);
    executive = await user('Eve Exec', 'eve-exec', [
      'MEMBER',
      'EXECUTIVE_ADMIN',
    ]);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('access (ADM-06)', () => {
    it('requires authentication', async () => {
      const response = await h.call(null, 'get', AUDIT).expect(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it.each([
      ['a Member', ['MEMBER'], []],
      ['a Department Admin', ['MEMBER', 'DEPARTMENT_ADMIN'], ['GALLERY']],
    ])('refuses %s', async (_label, roles, scopes) => {
      const caller = await user('Casey Caller', 'casey-caller', roles, {
        scopes,
      });
      const response = await h.call(caller, 'get', AUDIT).expect(403);
      expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
    });

    it('lets an Executive Admin and a Super Admin read', async () => {
      await h.call(executive, 'get', AUDIT).expect(200);
      await h.call(superAdmin, 'get', AUDIT).expect(200);
    });
  });

  describe('readable entries (ADM-01, acceptance criterion)', () => {
    it('shows a Phase 06 role assignment with names and the changed role', async () => {
      const target = await user('Tara Target', 'tara-target', ['MEMBER'], {
        email: 'tara@example.org',
      });
      await h
        .call(superAdmin, 'post', `${ACCOUNTS}/${target.memberId}/roles`, {
          roleCode: 'EXECUTIVE_ADMIN',
        })
        .expect(200);

      const response = await h.call(executive, 'get', AUDIT).expect(200);
      const [entry] = response.body.items as Entry[];
      expect(entry).toEqual({
        id: expect.any(String),
        createdAt: expect.any(String),
        action: 'ROLE_ASSIGN',
        entityType: 'user_role',
        actor: { kind: 'MEMBER', name: 'Sam Super' },
        subject: { name: 'Tara Target' },
        via: null,
        changes: [
          {
            field: 'role',
            before: null,
            after: 'EXECUTIVE_ADMIN',
            redacted: false,
          },
        ],
      });
      const raw = JSON.stringify(response.body);
      expect(raw).not.toContain(target.userId);
      expect(raw).not.toContain(superAdmin.userId);
      expect(raw).not.toContain('tara@example.org');
    });

    it('names system operations and the flow behind a change', async () => {
      await row({
        actorUserId: null,
        action: 'CREATE',
        entityType: 'member',
        entityId: executive.memberId,
        afterData: {
          slug: 'eve-exec',
          fullName: 'Eve Exec',
          source: 'roster-import',
        },
      });
      await row({
        actorUserId: superAdmin.userId,
        action: 'CREATE',
        entityType: 'member',
        entityId: executive.memberId,
        afterData: { slug: 'eve-exec', via: 'admin-invite' },
      });

      const { body } = await h.call(superAdmin, 'get', AUDIT).expect(200);
      const [invite, imported] = body.items as Entry[];
      expect(imported.actor).toEqual({
        kind: 'SYSTEM',
        name: 'System: roster import',
      });
      expect(imported.subject).toEqual({ name: 'Eve Exec' });
      expect(invite.via).toBe('admin-invite');
      expect(invite.changes.map(({ field }) => field)).toEqual(['slug']);
    });

    it('redacts private fields and returns no raw payload, IP or user agent', async () => {
      await h.prisma.auditLog.create({
        data: {
          actorUserId: superAdmin.userId,
          action: 'UPDATE',
          entityType: 'member',
          entityId: executive.memberId,
          beforeData: { email: 'old@example.org', phone: '01711111111' },
          afterData: {
            email: 'new@example.org',
            phone: '01822222222',
            studentId: '2112345678',
            bio: 'Now public',
          },
          ipAddress: '203.0.113.7',
          userAgent: 'SecretBrowser/1.0',
        },
      });

      const { body } = await h.call(superAdmin, 'get', AUDIT).expect(200);
      const [entry] = body.items as Entry[];
      // JSONB stores keys in its own order, so compare as a set.
      const byField = [...entry.changes].sort((a, b) =>
        a.field.localeCompare(b.field),
      );
      expect(byField).toEqual([
        { field: 'bio', before: null, after: 'Now public', redacted: false },
        { field: 'email', before: null, after: null, redacted: true },
        { field: 'phone', before: null, after: null, redacted: true },
        { field: 'studentId', before: null, after: null, redacted: true },
      ]);
      const raw = JSON.stringify(body);
      for (const secret of [
        'example.org',
        '01711111111',
        '01822222222',
        '2112345678',
        '203.0.113.7',
        'SecretBrowser',
        executive.memberId,
      ]) {
        expect(raw).not.toContain(secret);
      }
      expect(Object.keys(entry).sort()).toEqual([
        'action',
        'actor',
        'changes',
        'createdAt',
        'entityType',
        'id',
        'subject',
        'via',
      ]);
    });

    it('says "Unknown account" for an actor with no member', async () => {
      await row({
        actorUserId: '00000000-0000-4000-8000-000000000001',
        action: 'DELETE',
        entityType: 'member',
        entityId: '00000000-0000-4000-8000-000000000002',
      });
      const { body } = await h.call(superAdmin, 'get', AUDIT).expect(200);
      const [entry] = body.items as Entry[];
      expect(entry.actor).toEqual({ kind: 'UNKNOWN', name: 'Unknown account' });
      expect(entry.subject).toBeNull();
    });
  });

  describe('filters and pagination', () => {
    const at = (iso: string) => new Date(iso);

    beforeEach(async () => {
      await row({
        actorUserId: superAdmin.userId,
        action: 'ROLE_ASSIGN',
        entityType: 'user_role',
        entityId: `${executive.userId}:x`,
        afterData: { role: 'EXECUTIVE_ADMIN' },
        createdAt: at('2026-01-10T10:00:00Z'),
      });
      await row({
        actorUserId: executive.userId,
        action: 'UPDATE',
        entityType: 'admin_scopes',
        entityId: superAdmin.userId,
        beforeData: { scopes: [] },
        afterData: { scopes: ['GALLERY'] },
        createdAt: at('2026-02-10T10:00:00Z'),
      });
      await row({
        actorUserId: null,
        action: 'CREATE',
        entityType: 'member',
        entityId: executive.memberId,
        afterData: { slug: 'eve-exec', source: 'bootstrap-super-admin' },
        createdAt: at('2026-03-10T10:00:00Z'),
      });
    });

    const list = async (query: string) =>
      (await h.call(superAdmin, 'get', `${AUDIT}?${query}`).expect(200))
        .body as { items: Entry[]; total: number };

    it('filters by action and by entity type', async () => {
      expect((await list('action=ROLE_ASSIGN')).items).toHaveLength(1);
      const scopes = await list('entityType=admin_scopes');
      expect(scopes.total).toBe(1);
      expect(scopes.items[0].changes).toEqual([
        { field: 'scopes', before: null, after: 'GALLERY', redacted: false },
      ]);
    });

    it('filters by actor name or email, and matches nothing for a stranger', async () => {
      const byName = await list('actor=eve');
      expect(byName.items.map((entry) => entry.actor.name)).toEqual([
        'Eve Exec',
      ]);
      expect((await list('actor=nobody-like-this')).total).toBe(0);
    });

    it('filters by date range, start inclusive and end exclusive', async () => {
      const febOnly = await list(
        'from=2026-02-10T10:00:00Z&to=2026-03-10T10:00:00Z',
      );
      expect(febOnly.items.map((entry) => entry.action)).toEqual(['UPDATE']);
    });

    it.each([
      'action=EXPLODE',
      'entityType=secrets',
      'from=yesterday',
      'pageSize=101',
      'page=0',
      'unknown=1',
      'from=2026-03-01T00:00:00Z&to=2026-02-01T00:00:00Z',
    ])('rejects %s with 400', async (query) => {
      const response = await h
        .call(superAdmin, 'get', `${AUDIT}?${query}`)
        .expect(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
    });

    it('pages newest first with a stable order when timestamps tie', async () => {
      const tie = at('2026-04-01T00:00:00Z');
      for (let i = 0; i < 4; i++) {
        await row({
          actorUserId: superAdmin.userId,
          action: 'UPDATE',
          entityType: 'member',
          entityId: executive.memberId,
          afterData: { bio: `v${i}` },
          createdAt: tie,
        });
      }

      const pages = [
        await list('pageSize=3&page=1'),
        await list('pageSize=3&page=2'),
        await list('pageSize=3&page=3'),
      ];
      const ids = pages.flatMap((page) => page.items.map((entry) => entry.id));
      expect(pages[0].total).toBe(7);
      expect(new Set(ids).size).toBe(7);
      expect(pages[2].items.map((entry) => entry.action)).toEqual([
        'ROLE_ASSIGN',
      ]);
      // Same query again, same order.
      expect((await list('pageSize=3&page=1')).items).toEqual(pages[0].items);
    });
  });
});
