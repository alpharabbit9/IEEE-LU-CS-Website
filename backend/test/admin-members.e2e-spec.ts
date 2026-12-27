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

// Member administration (plan.md Phase 17, ADR 0019).
const ADMIN = '/api/v1/admin/members';
const PUBLIC = '/api/v1/members';

describe('Members: administration', () => {
  let h: AdminHarness;
  let exec: TestUser;

  const user = async (slug: string, roles: string[], extra = {}) => {
    const created = await createTestUser(h.prisma, {
      fullName: slug,
      slug,
      roles,
      ...extra,
    });
    await h.signIn(created);
    return created;
  };
  const add = async (body: object = {}) =>
    (
      await h
        .call(exec, 'post', ADMIN, {
          fullName: 'Ada Lovelace',
          status: 'ACTIVE',
          ...body,
        })
        .expect(201)
    ).body;
  const audits = (entityId: string) =>
    h.prisma.auditLog.findMany({
      where: { entityId },
      orderBy: { createdAt: 'asc' },
    });

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    exec = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
  });
  afterAll(() => stopAdminHarness(h));

  it('is closed to visitors, members and Department Admins', async () => {
    const plain = await user('mia', ['MEMBER']);
    const dept = await user('dan', ['MEMBER', 'DEPARTMENT_ADMIN'], {
      scopes: ['EVENTS'],
    });
    const { id } = await add();
    for (const [method, path] of [
      ['get', ADMIN],
      ['get', `${ADMIN}/${id}`],
      ['post', ADMIN],
      ['patch', `${ADMIN}/${id}`],
      ['post', `${ADMIN}/${id}/status`],
      ['delete', `${ADMIN}/${id}`],
      ['post', `${ADMIN}/${id}/restore`],
      ['post', `${ADMIN}/${id}/photo`],
      ['delete', `${ADMIN}/${id}/photo`],
    ] as const) {
      await h.call(null, method, path).expect(401);
      for (const who of [plain, dept]) {
        const { body } = await h.call(who, method, path).expect(403);
        expect(body.code).toBe('INSUFFICIENT_PERMISSION');
      }
    }
  });

  it('creates a full record, with history and an audit row free of private data', async () => {
    const body = await add({
      email: 'Ada@Example.org',
      studentId: 'S-1',
      ieeeId: ' LM1 ',
      batch: '54',
      joiningDate: '2024-01-10',
      links: [{ type: 'GITHUB', url: 'https://github.com/ada' }],
    });
    expect(body).toMatchObject({
      slug: 'ada-lovelace',
      email: 'ada@example.org',
      ieeeId: 'lm1',
      joiningDate: '2024-01-10',
      hasAccount: false,
      statusHistory: [{ from: null, to: 'ACTIVE', changedBy: 'erin-exec' }],
    });
    const [entry] = await audits(body.id);
    expect(entry.action).toBe('CREATE');
    expect(JSON.stringify(entry.afterData)).not.toMatch(/example|S-1|lm1/i);
  });

  it('keeps the slug when the name changes, and never gives it out again', async () => {
    const { id, slug } = await add();
    const { body } = await h
      .call(exec, 'patch', `${ADMIN}/${id}`, { fullName: 'Ada King' })
      .expect(200);
    expect(body).toMatchObject({ fullName: 'Ada King', slug });
    await h.call(exec, 'patch', `${ADMIN}/${id}`, { slug: 'x' }).expect(400);
    await h.call(exec, 'delete', `${ADMIN}/${id}`).expect(204);
    expect((await add()).slug).toBe('ada-lovelace-2');
  });

  it('audits only what changed, and private changes without their values', async () => {
    const { id } = await add({ department: 'CSE' });
    await h
      .call(exec, 'patch', `${ADMIN}/${id}`, {
        department: 'EEE',
        phone: '+880 17',
      })
      .expect(200);
    await h
      .call(exec, 'patch', `${ADMIN}/${id}`, { department: 'EEE' })
      .expect(200);
    const rows = await audits(id);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      action: 'UPDATE',
      beforeData: { department: 'CSE' },
      afterData: { department: 'EEE', privateDetails: ['phone'] },
    });
  });

  it('refuses an email, student ID or IEEE number that is taken, in any case', async () => {
    await add({ email: 'a@x.org', studentId: 'AB1', ieeeId: 'LM9' });
    for (const [body, code] of [
      [{ email: 'A@X.ORG' }, 'EMAIL_ALREADY_REGISTERED'],
      [{ studentId: 'ab1' }, 'STUDENT_ID_ALREADY_REGISTERED'],
      [{ ieeeId: 'lm9' }, 'IEEE_ID_ALREADY_REGISTERED'],
    ] as const) {
      const response = await h
        .call(exec, 'post', ADMIN, {
          fullName: 'Bo B',
          status: 'ACTIVE',
          ...body,
        })
        .expect(409);
      expect(response.body.code).toBe(code);
    }
  });

  it('does not change the email a member signs in with', async () => {
    const mia = await user('mia', ['MEMBER'], { email: 'mia@x.org' });
    const path = `${ADMIN}/${mia.memberId}`;
    const { body } = await h
      .call(exec, 'patch', path, { email: 'new@x.org' })
      .expect(422);
    expect(body.code).toBe('MEMBER_EMAIL_LINKED');
    await h
      .call(exec, 'patch', path, { email: 'mia@x.org', batch: '3' })
      .expect(200);
  });

  describe('status', () => {
    it('needs a sensible date for alumni, keeps their page, writes history', async () => {
      const { id, slug } = await add({ joiningDate: '2024-01-10' });
      const change = (body: object) =>
        h.call(exec, 'post', `${ADMIN}/${id}/status`, body);
      await change({ status: 'ALUMNI' }).expect(400);
      await change({ status: 'ALUMNI', alumniSince: '2023-01-01' }).expect(400);
      await change({ status: 'ALUMNI', alumniSince: '2999-01-01' }).expect(400);
      await change({ status: 'APPLICANT' }).expect(400);
      const { body } = await change({
        status: 'ALUMNI',
        alumniSince: '2025-06-30',
        reason: 'Graduated',
      }).expect(200);
      expect(body).toMatchObject({
        membershipStatus: 'ALUMNI',
        alumniSince: '2025-06-30',
        statusHistory: [
          { from: 'ACTIVE', to: 'ALUMNI', reason: 'Graduated' },
          { from: null, to: 'ACTIVE' },
        ],
      });
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(200);
      expect((await audits(id)).at(-1)?.action).toBe('STATUS_CHANGE');

      const back = await change({ status: 'INACTIVE' }).expect(200);
      expect(back.body.alumniSince).toBeNull();
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
    });

    it('does nothing when the status is already that one', async () => {
      const { id } = await add();
      const { body } = await h
        .call(exec, 'post', `${ADMIN}/${id}/status`, { status: 'ACTIVE' })
        .expect(200);
      expect(body.statusHistory).toHaveLength(1);
      expect(await audits(id)).toHaveLength(1);
    });
  });

  it('removes and restores; a removed member cannot sign in', async () => {
    const mia = await user('mia', ['MEMBER']);
    const path = `${ADMIN}/${mia.memberId}`;
    await h.call(exec, 'delete', path).expect(204);
    await h.call(mia, 'get', '/api/v1/me/profile').expect(401);
    await h.call(exec, 'patch', path, { batch: '1' }).expect(404);
    const removed = await h
      .call(exec, 'get', `${ADMIN}?view=removed`)
      .expect(200);
    expect(removed.body.items).toHaveLength(1);
    await h.call(exec, 'post', `${path}/restore`).expect(200);
    await h.call(mia, 'get', '/api/v1/me/profile').expect(200);
    expect((await audits(mia.memberId)).map(({ action }) => action)).toEqual([
      'DELETE',
      'RESTORE',
    ]);
  });

  it('does not remove someone who holds an admin role', async () => {
    const sam = await user('sam', ['MEMBER', 'SUPER_ADMIN']);
    const { body } = await h
      .call(exec, 'delete', `${ADMIN}/${sam.memberId}`)
      .expect(422);
    expect(body.code).toBe('MEMBER_HAS_ADMIN_ROLE');
  });

  it('searches, filters, sorts and pages', async () => {
    await add({ fullName: 'Tanvir Rahman', studentId: 'QQ7', batch: '54' });
    await add({ fullName: 'Bela Bartok', batch: '55', status: 'INACTIVE' });
    const names = async (query: string) =>
      (
        await h.call(exec, 'get', `${ADMIN}?${query}`).expect(200)
      ).body.items.map(({ fullName }: { fullName: string }) => fullName);
    expect(await names('search=Rahmn')).toEqual(['Tanvir Rahman']);
    expect(await names('search=qq7')).toEqual(['Tanvir Rahman']);
    expect(await names('status=INACTIVE')).toEqual(['Bela Bartok']);
    expect(await names('batch=54')).toEqual(['Tanvir Rahman']);
    expect(await names('sort=name_desc&pageSize=1&page=2')).toEqual([
      'Tanvir Rahman',
    ]);
    await h.call(exec, 'get', `${ADMIN}?sort=password`).expect(400);
    const filters = await h.call(exec, 'get', `${ADMIN}/filters`).expect(200);
    expect(filters.body).toEqual({ departments: [], batches: ['54', '55'] });
  });
});
