import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { AuditAction } from '../src/audit/audit-actions.js';
import { AuditService } from '../src/audit/audit.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';
import { authError, createdUser } from './helpers/fake-supabase.js';

// Join applications (plan.md Phase 14, ADR 0016; Architecture §41, §53, §82).
const PUBLIC = '/api/v1/applications';
const ADMIN = '/api/v1/admin/applications';
const PROXY_SECRET = 'proxy-secret-for-application-tests-012345';

const APPLICATION = {
  name: 'Ayesha Rahman',
  email: 'ayesha@example.org',
  phone: '+880 1700-000000',
  studentId: '0182220012001',
  department: 'CSE',
  batch: '62',
  interests: 'Machine learning, web development',
  motivation: 'I want to learn with others and help to run workshops.',
  elapsedMs: 60_000,
};

describe('Join applications', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let sink: string;
  let visitors = 0;

  const user = async (slug: string, roles: string[], scopes: string[] = []) => {
    const created = await createTestUser(h.prisma, {
      fullName: slug,
      slug,
      roles,
      scopes,
    });
    await h.signIn(created);
    return created;
  };
  const apply = (body: object = {}, ip = `198.51.100.${++visitors}`) =>
    h
      .call(null, 'post', PUBLIC)
      .set('x-client-ip', ip)
      .set('x-proxy-secret', PROXY_SECRET)
      .send({ ...APPLICATION, ...body });
  /** Stores an application and returns its id, optionally already under review. */
  const submitted = async (body: object = {}, underReview = false) => {
    const email = (body as { email?: string }).email ?? APPLICATION.email;
    await apply(body).expect(204);
    const { id } = await h.prisma.application.findFirstOrThrow({
      where: { email },
      orderBy: { createdAt: 'desc' },
    });
    if (underReview) await act(id, 'start-review').expect(200);
    return id;
  };
  const act = (id: string, step: string, body?: object, by = admin) =>
    h.call(by, 'post', `${ADMIN}/${id}/${step}`, body);
  const row = (id: string) =>
    h.prisma.application.findUniqueOrThrow({ where: { id } });
  const newMembers = () =>
    h.prisma.member.findMany({
      where: { fullName: { startsWith: 'Ayesha' } },
      include: { membershipStatus: true, statusHistory: true },
    });
  const emails = async (count: number) => {
    let files: string[] = [];
    for (let tries = 0; tries < 40 && files.length < count; tries++) {
      files = await readdir(sink);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    return Promise.all(
      files.map(async (file) =>
        JSON.parse(await readFile(path.join(sink, file), 'utf8')),
      ),
    );
  };

  beforeAll(async () => {
    sink = await mkdtemp(path.join(tmpdir(), 'application-sink-'));
    process.env.EMAIL_SINK_DIR = sink;
    process.env.RESEND_API_KEY = '';
    process.env.PROXY_SHARED_SECRET = PROXY_SECRET;
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    for (const file of await readdir(sink)) await rm(path.join(sink, file));
    admin = await user('erin-executive', ['MEMBER', 'EXECUTIVE_ADMIN']);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    await stopAdminHarness(h);
    await rm(sink, { recursive: true, force: true });
  });

  describe('applying', () => {
    it('stores the application and confirms it without repeating what was typed', async () => {
      const response = await apply({
        email: ' Ayesha@Example.org ',
        ieeeMembershipNumber: '',
      }).expect(204);
      expect(response.body).toEqual({});
      const [stored] = await h.prisma.application.findMany();
      expect(stored).toMatchObject({
        name: APPLICATION.name,
        email: 'ayesha@example.org',
        ieeeMembershipNumber: null,
        status: 'SUBMITTED',
        reviewedAt: null,
      });
      const [email] = await emails(1);
      expect(email.to).toBe('ayesha@example.org');
      expect(email.subject).toMatch(/^We received your application/);
      expect(JSON.stringify(email)).not.toContain(APPLICATION.name);
    });

    it.each([
      ['name', { name: 'A' }],
      ['email', { email: 'nobody' }],
      ['phone', { phone: 'call me' }],
      ['studentId', { studentId: 'no spaces allowed' }],
      ['ieeeMembershipNumber', { ieeeMembershipNumber: '#1' }],
      ['motivation', { motivation: 'Because.' }],
      ['status', { status: 'APPROVED' }],
    ])('refuses a bad %s', async (field, body) => {
      const response = await apply(body).expect(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
      expect(await h.prisma.application.count()).toBe(0);
    });

    it('drops what a script sends and refuses what came too fast', async () => {
      await apply({ extraInfo: 'x' }).expect(204);
      const fast = await apply({ elapsedMs: 100 }).expect(422);
      expect(fast.body.code).toBe('SUBMITTED_TOO_FAST');
      expect(await h.prisma.application.count()).toBe(0);
    });

    it('allows one open application per address, also at the same moment', async () => {
      const answers = await Promise.all([apply(), apply(), apply()]);
      expect(answers.map(({ status }) => status).sort()).toEqual([
        204, 409, 409,
      ]);
      const again = await apply({ email: 'AYESHA@example.org' }).expect(409);
      expect(again.body.code).toBe('APPLICATION_ALREADY_OPEN');
    });

    it('lets a rejected applicant apply again and keeps the first application', async () => {
      const id = await submitted({}, true);
      await act(id, 'reject', { note: 'Incomplete.' }).expect(200);
      await apply().expect(204);
      expect(await h.prisma.application.count()).toBe(2);
    });

    it('stops one visitor after five', async () => {
      const ip = '192.0.2.77';
      for (let i = 0; i < 5; i++) {
        await apply({ extraInfo: 'x' }, ip).expect(204);
      }
      await apply({ extraInfo: 'x' }, ip).expect(429);
    });
  });

  describe('who may review', () => {
    it('refuses visitors, members and Department Admins', async () => {
      const id = await submitted();
      const others = [
        await user('mia-member', ['MEMBER']),
        await user('dan-dept', ['MEMBER', 'DEPARTMENT_ADMIN'], ['EVENTS']),
      ];
      const routes = [
        ['get', ADMIN],
        ['get', `${ADMIN}/${id}`],
        ['post', `${ADMIN}/${id}/start-review`],
        ['post', `${ADMIN}/${id}/approve`],
        ['post', `${ADMIN}/${id}/reject`],
      ] as const;
      for (const [method, url] of routes) {
        await h.call(null, method, url).expect(401);
        for (const other of others) {
          await h.call(other, method, url).expect(403);
        }
      }
      expect((await row(id)).status).toBe('SUBMITTED');
    });
  });

  describe('the queue', () => {
    it('filters, searches, sorts and pages without the long private answers', async () => {
      const first = await submitted();
      await submitted({ name: 'Babul', email: 'b@example.org' }, true);
      await submitted({ name: 'Chitra', email: 'c@example.org' });
      const list = async (query: string) =>
        (await h.call(admin, 'get', `${ADMIN}?${query}`).expect(200)).body;
      const names = async (query: string) =>
        (await list(query)).items.map(({ name }: { name: string }) => name);

      expect(await names('')).toEqual(['Chitra', 'Babul', APPLICATION.name]);
      expect(await names('sort=oldest&pageSize=1&page=2')).toEqual(['Babul']);
      expect(await names('status=UNDER_REVIEW')).toEqual(['Babul']);
      expect(await names('search=B@EXAMPLE')).toEqual(['Babul']);
      expect((await list('status=OPEN')).total).toBe(3);
      expect(Object.keys((await list('')).items[0]).sort()).toEqual([
        'batch',
        'createdAt',
        'department',
        'email',
        'id',
        'name',
        'status',
      ]);
      const detail = await h.call(admin, 'get', `${ADMIN}/${first}`);
      expect(detail.body).toMatchObject({
        phone: APPLICATION.phone,
        motivation: APPLICATION.motivation,
        reviewedBy: null,
      });
      await h.call(admin, 'get', `${ADMIN}?status=NOPE`).expect(400);
      await h.call(admin, 'get', `${ADMIN}/${admin.userId}`).expect(404);
    });
  });

  describe('deciding', () => {
    it('only follows Submitted → Under review → decided', async () => {
      const id = await submitted();
      for (const step of ['approve', 'reject']) {
        const early = await act(id, step, { note: 'Too early.' }).expect(422);
        expect(early.body.code).toBe('APPLICATION_TRANSITION_INVALID');
      }
      await act(id, 'start-review').expect(200);
      await act(id, 'start-review').expect(422);
      await act(id, 'reject', { note: ' ' }).expect(400);
      await act(id, 'reject', { note: 'Not a student here.' }).expect(200);
      for (const step of ['start-review', 'approve', 'reject']) {
        await act(id, step, { note: 'Too late.' }).expect(422);
      }
      expect(h.supabase.inviteRequests()).toEqual([]);
    });

    it('rejects with a note that reaches neither the applicant nor the audit log', async () => {
      const id = await submitted({}, true);
      const { body } = await act(id, 'reject', {
        note: 'Not a student here.',
      }).expect(200);
      expect(body).toMatchObject({
        status: 'REJECTED',
        reviewNotes: 'Not a student here.',
        reviewedBy: 'erin-executive',
        reviewedAt: expect.any(String),
      });
      const sent = await emails(2);
      expect(sent.map(({ subject }) => subject).join()).toContain(
        'About your application',
      );
      const audit = await h.prisma.auditLog.findMany({
        where: { entityId: id },
      });
      expect(audit.map(({ action }) => action).sort()).toEqual([
        'REJECT',
        'STATUS_CHANGE',
      ]);
      const written = JSON.stringify([sent, audit]);
      expect(written).not.toContain('Not a student here.');
      expect(JSON.stringify(audit)).not.toContain(APPLICATION.email);
      expect(await newMembers()).toEqual([]);
    });

    it('approves: invitation, member, role, history, audit and email together', async () => {
      const id = await submitted({ ieeeMembershipNumber: 'LM12345' }, true);
      const { body } = await act(id, 'approve').expect(200);
      expect(body.status).toBe('APPROVED');

      expect(h.supabase.inviteRequests()).toEqual([
        expect.objectContaining({ email: APPLICATION.email }),
      ]);
      const [member, ...rest] = await newMembers();
      expect(rest).toEqual([]);
      expect(member).toMatchObject({
        email: APPLICATION.email,
        phone: APPLICATION.phone,
        studentId: APPLICATION.studentId,
        ieeeId: 'lm12345',
        department: 'CSE',
        batch: '62',
        membershipStatus: { code: 'ACTIVE' },
        statusHistory: [
          expect.objectContaining({
            changedBy: admin.userId,
            fromStatusId: null,
          }),
        ],
      });
      expect((await row(id)).createdMemberId).toBe(member.id);
      const roles = await h.prisma.userRole.findMany({
        where: { userId: member.userId! },
        include: { role: true },
      });
      expect(roles.map(({ role }) => role.code)).toEqual(['MEMBER']);
      const audit = await h.prisma.auditLog.findMany({
        where: { entityId: { in: [id, member.id] } },
      });
      expect(audit.map(({ action }) => action)).toEqual(
        expect.arrayContaining(['APPROVE', 'CREATE']),
      );
      expect((await emails(2)).map(({ subject }) => subject).join()).toContain(
        'Welcome to the chapter',
      );
    });

    it('undoes everything when the last step fails, and the approval can be repeated', async () => {
      const id = await submitted({}, true);
      const audit = h.app.get(AuditService);
      const record = audit.record.bind(audit);
      jest.spyOn(audit, 'record').mockImplementation((entry, tx) => {
        if (entry.action === AuditAction.APPROVE) throw new Error('disk full');
        return record(entry, tx);
      });
      await act(id, 'approve').expect(500);
      expect(await newMembers()).toEqual([]);
      expect((await row(id)).status).toBe('UNDER_REVIEW');
      expect(h.supabase.deletedUserIds()).toHaveLength(1);

      jest.restoreAllMocks();
      await act(id, 'approve').expect(200);
      expect(await newMembers()).toHaveLength(1);
    });

    it('changes nothing when Supabase refuses the invitation', async () => {
      const id = await submitted({}, true);
      h.supabase.onInvite(() => authError(500, 'unexpected_failure'));
      await act(id, 'approve').expect(503);
      expect(await newMembers()).toEqual([]);
      expect((await row(id)).status).toBe('UNDER_REVIEW');
    });

    it('keeps the one account when two admins approve at the same moment', async () => {
      const id = await submitted({}, true);
      // As Supabase does: inviting an address again answers with the same user.
      const sameUser = createdUser(APPLICATION.email);
      h.supabase.onInvite(() => sameUser);
      const answers = await Promise.all([
        act(id, 'approve'),
        act(id, 'approve'),
      ]);
      const statuses = answers.map(({ status }) => status).sort();
      expect(statuses[0]).toBe(200);
      expect([409, 422]).toContain(statuses[1]);
      expect(await newMembers()).toHaveLength(1);
      expect(h.supabase.deletedUserIds()).toEqual([]);
    });
  });

  describe('someone the chapter already knows', () => {
    const roster = async (data: object) => {
      const { id } = await h.prisma.membershipStatus.findUniqueOrThrow({
        where: { code: 'INACTIVE' },
      });
      return h.prisma.member.create({
        data: {
          slug: 'ayesha-rahman',
          fullName: 'Ayesha Rahman',
          membershipStatusId: id,
          ...data,
        },
      });
    };

    it('completes the roster record instead of adding a second member', async () => {
      const known = await roster({ ieeeId: 'lm777', department: 'EEE' });
      const id = await submitted({ ieeeMembershipNumber: 'LM777' }, true);
      await act(id, 'approve').expect(200);
      const [member, ...rest] = await newMembers();
      expect(rest).toEqual([]);
      expect(member).toMatchObject({
        id: known.id,
        slug: 'ayesha-rahman',
        email: APPLICATION.email,
        department: 'EEE',
        batch: '62',
        membershipStatus: { code: 'ACTIVE' },
      });
      expect(member.userId).not.toBeNull();
      expect(member.statusHistory).toHaveLength(1);
      expect((await row(id)).createdMemberId).toBe(known.id);
    });

    it.each([
      [
        'has an account',
        { userId: '6f9619ff-8b86-4d01-b42d-00cf4fc964ff' },
        'EMAIL_ALREADY_REGISTERED',
      ],
      [
        'has another name',
        { fullName: 'Ayesha Karim' },
        'APPLICANT_MATCH_CONFLICT',
      ],
      ['was removed', { deletedAt: new Date() }, 'APPLICANT_MATCH_CONFLICT'],
    ])(
      'refuses before inviting when the match %s',
      async (_case, data, code) => {
        await roster({ studentId: APPLICATION.studentId, ...data });
        const id = await submitted({}, true);
        const { body } = await act(id, 'approve').expect(409);
        expect(body.code).toBe(code);
        expect(h.supabase.inviteRequests()).toEqual([]);
        expect((await row(id)).status).toBe('UNDER_REVIEW');
      },
    );
  });
});
