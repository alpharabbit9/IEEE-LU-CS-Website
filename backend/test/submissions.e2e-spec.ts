import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import request from 'supertest';
import sharp from 'sharp';
import { seedAchievementCategories } from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

const MINE = '/api/v1/me/achievements';
const MY_LIST = '/api/v1/me/submissions';
const QUEUE = '/api/v1/admin/submissions';
const ADMIN = '/api/v1/admin/achievements';
const PUBLIC = '/api/v1/achievements';

/** Phase 28 (plan.md): the shared review workflow with achievements as its first content (ADR 0028). */
describe('submissions and achievements', () => {
  let h: AdminHarness;
  let author: TestUser;
  let other: TestUser;
  let reviewer: TestUser;
  let scoped: TestUser;
  let outside: TestUser;
  let categoryId: string;

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedAchievementCategories(h.prisma);
    categoryId = (
      await h.prisma.achievementCategory.findUniqueOrThrow({
        where: { slug: 'hackathon' },
      })
    ).id;
  }, 60_000);
  afterAll(() => stopAdminHarness(h));

  beforeEach(async () => {
    await resetAdminHarness(h);
    const user = (fullName: string, roles?: string[], scopes?: string[]) =>
      createTestUser(h.prisma, {
        fullName,
        slug: fullName.toLowerCase().replaceAll(' ', '-'),
        roles,
        scopes,
        email: `${fullName.split(' ')[0].toLowerCase()}@example.org`,
      });
    author = await user('Ada Author');
    other = await user('Omar Other');
    reviewer = await user('Rima Reviewer', ['EXECUTIVE_ADMIN']);
    scoped = await user('Sami Scoped', ['DEPARTMENT_ADMIN'], ['ACHIEVEMENTS']);
    outside = await user('Oli Outside', ['DEPARTMENT_ADMIN'], ['EVENTS']);
    for (const one of [author, other, reviewer, scoped, outside]) {
      await h.signIn(one);
    }
  });

  const input = (over: object = {}) => ({
    title: 'First place at BuildFest',
    categoryId,
    rank: '1st place',
    issuer: 'BuildFest',
    eventName: 'BuildFest 2026',
    achievementDate: '2026-03-01',
    proofUrl: 'https://example.org/proof',
    ...over,
  });
  const draft = async (over: object = {}) =>
    (await h.call(author, 'post', MINE, input(over)).expect(201)).body as {
      id: string;
      submissionId: string;
    };
  const submit = (submissionId: string, user = author) =>
    h.call(user, 'post', `${MY_LIST}/${submissionId}/submit`);
  const decide = (
    submissionId: string,
    step: string,
    body?: object,
    user = reviewer,
  ) => h.call(user, 'post', `${QUEUE}/${submissionId}/${step}`, body);
  const publish = async (over: object = {}) => {
    const made = await draft(over);
    await submit(made.submissionId).expect(204);
    await decide(made.submissionId, 'start-review').expect(200);
    await decide(made.submissionId, 'approve').expect(200);
    return made;
  };
  const publicTitles = async (query = '') =>
    (
      (
        await request(h.app.getHttpServer())
          .get(`${PUBLIC}${query}`)
          .expect(200)
      ).body.items as { title: string }[]
    ).map(({ title }) => title);

  it('goes from draft through a return to the website, and tells the author each time', async () => {
    const { id, submissionId } = await draft();
    // A draft is nobody else's business.
    await h.call(reviewer, 'get', `${QUEUE}/${submissionId}`).expect(404);
    await h.call(reviewer, 'get', `${ADMIN}/${id}`).expect(404);
    expect((await h.call(reviewer, 'get', QUEUE).expect(200)).body.total).toBe(
      0,
    );

    await submit(submissionId).expect(204);
    const queue = (await h.call(reviewer, 'get', QUEUE).expect(200)).body;
    expect(queue.items).toEqual([
      expect.objectContaining({
        id: submissionId,
        contentType: 'ACHIEVEMENT',
        title: 'First place at BuildFest',
        status: 'SUBMITTED',
        author: { memberId: author.memberId, name: 'Ada Author' },
      }),
    ]);
    // With the reviewers, so the author waits.
    const locked = await h
      .call(author, 'put', `${MINE}/${id}`, input())
      .expect(422);
    expect(locked.body.code).toBe('SUBMISSION_LOCKED');

    await decide(submissionId, 'start-review').expect(200);
    await decide(submissionId, 'return', {}).expect(400);
    await decide(submissionId, 'return', { feedback: '  ' }).expect(400);
    await decide(submissionId, 'return', { feedback: 'Add the date.' }).expect(
      200,
    );
    const [mine] = (await h.call(author, 'get', MY_LIST).expect(200)).body;
    expect(mine).toMatchObject({
      status: 'RETURNED',
      feedback: 'Add the date.',
    });

    await h
      .call(
        author,
        'put',
        `${MINE}/${id}`,
        input({ title: 'First place, BuildFest 2026' }),
      )
      .expect(200);
    await submit(submissionId).expect(204);
    await decide(submissionId, 'start-review').expect(200);
    expect(await publicTitles()).toEqual([]);
    const done = (await decide(submissionId, 'approve').expect(200)).body;
    expect(done.history.map((step: { to: string }) => step.to)).toEqual([
      'APPROVED',
      'UNDER_REVIEW',
      'SUBMITTED',
      'RETURNED',
      'UNDER_REVIEW',
      'SUBMITTED',
      'DRAFT',
    ]);
    expect(await publicTitles()).toEqual(['First place, BuildFest 2026']);
    await h.call(author, 'put', `${MINE}/${id}`, input()).expect(422);

    const row = await h.prisma.achievement.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({
      status: 'APPROVED',
      reviewedBy: reviewer.userId,
    });
    expect(row.publishedAt).toBeInstanceOf(Date);
    const bell = (
      await h.call(author, 'get', '/api/v1/me/notifications').expect(200)
    ).body;
    expect(bell.unreadCount).toBe(6);
    expect(bell.items[0]).toMatchObject({
      type: 'SUBMISSION_APPROVED',
      isRead: false,
    });
    const audit = await h.prisma.auditLog.findMany({
      where: { entityType: 'achievement', entityId: id },
      orderBy: { createdAt: 'asc' },
    });
    expect(audit.map(({ action }) => action)).toEqual([
      'STATUS_CHANGE',
      'STATUS_CHANGE',
      'RETURN',
      'STATUS_CHANGE',
      'STATUS_CHANGE',
      'APPROVE',
    ]);
  });

  it('keeps notifications to their owner and marks them read', async () => {
    const { submissionId } = await draft();
    await submit(submissionId).expect(204);
    const path = '/api/v1/me/notifications';
    const [{ id }] = (await h.call(author, 'get', path)).body.items;
    expect((await h.call(other, 'get', path)).body).toEqual({
      items: [],
      unreadCount: 0,
    });
    await h.call(other, 'post', `${path}/${id}/read`).expect(204);
    expect((await h.call(author, 'get', path)).body.unreadCount).toBe(1);
    await h.call(author, 'post', `${path}/read`).expect(204);
    expect((await h.call(author, 'get', path)).body.unreadCount).toBe(0);
    await h.call(null, 'get', path).expect(401);
  });

  it('refuses every step the workflow does not have', async () => {
    const { submissionId } = await draft();
    await submit(submissionId).expect(204);
    const again = await submit(submissionId).expect(422);
    expect(again.body.code).toBe('SUBMISSION_TRANSITION_INVALID');
    await decide(submissionId, 'approve').expect(422);
    await decide(submissionId, 'archive').expect(422);
    await decide(submissionId, 'start-review').expect(200);
    await decide(submissionId, 'reject', { feedback: 'Not ours.' }).expect(200);
    for (const step of ['start-review', 'approve', 'archive']) {
      await decide(submissionId, step).expect(422);
    }
    await submit(submissionId).expect(422);
  });

  it('is approved once when two admins press the button together', async () => {
    const { submissionId } = await draft();
    await submit(submissionId).expect(204);
    await decide(submissionId, 'start-review').expect(200);
    const answers = await Promise.all([
      decide(submissionId, 'approve'),
      decide(submissionId, 'approve', undefined, scoped),
    ]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 422]);
    expect(
      await h.prisma.submissionStatusHistory.count({
        where: { submissionId, toStatus: 'APPROVED' },
      }),
    ).toBe(1);
  });

  it('changes nothing at all when one part fails', async () => {
    const { id, submissionId } = await draft();
    await submit(submissionId).expect(204);
    await decide(submissionId, 'start-review').expect(200);
    await h.prisma
      .$executeRaw`ALTER TABLE notifications ADD CONSTRAINT test_refuse CHECK (type <> 'SUBMISSION_APPROVED')`;
    try {
      await decide(submissionId, 'approve').expect(500);
    } finally {
      await h.prisma
        .$executeRaw`ALTER TABLE notifications DROP CONSTRAINT test_refuse`;
    }
    expect(
      await h.prisma.submission.findUnique({ where: { id: submissionId } }),
    ).toMatchObject({ status: 'UNDER_REVIEW' });
    expect(
      await h.prisma.achievement.findUnique({ where: { id } }),
    ).toMatchObject({ status: 'UNDER_REVIEW', publishedAt: null });
  });

  it('keeps members to their own work and admins to their section', async () => {
    const { id, submissionId } = await draft();
    for (const [method, path] of [
      ['get', `${MINE}/${id}`],
      ['put', `${MINE}/${id}`],
      ['delete', `${MINE}/${id}`],
      ['post', `${MY_LIST}/${submissionId}/submit`],
    ] as const) {
      await h
        .call(other, method, path, method === 'put' ? input() : undefined)
        .expect(404);
    }
    await h.call(null, 'post', MINE, input()).expect(401);
    await submit(submissionId).expect(204);
    await h.call(author, 'get', QUEUE).expect(403);
    await h
      .call(author, 'post', `${QUEUE}/${submissionId}/start-review`)
      .expect(403);
    for (const path of [QUEUE, `${QUEUE}/${submissionId}`, `${ADMIN}/${id}`]) {
      const refused = await h.call(outside, 'get', path).expect(403);
      expect(refused.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
    }
    await decide(submissionId, 'start-review', undefined, outside).expect(403);
    await decide(submissionId, 'start-review', undefined, scoped).expect(200);
    await decide(submissionId, 'approve', undefined, scoped).expect(200);
  });

  it('checks the form', async () => {
    const cases: [object, string][] = [
      [{ title: 'ab' }, 'title'],
      [{ achievementDate: '2999-01-01' }, 'achievementDate'],
      [{ categoryId: author.memberId }, 'categoryId'],
      [{ proofUrl: 'javascript:alert(1)' }, 'proofUrl'],
      [{ status: 'APPROVED' }, 'status'],
    ];
    for (const [over, field] of cases) {
      const { body } = await h
        .call(author, 'post', MINE, input(over))
        .expect(400);
      expect(body.details.map((one: { field: string }) => one.field)).toContain(
        field,
      );
    }
    expect(await h.prisma.achievement.count()).toBe(0);
  });

  it('keeps a proof file private and gives reviewers a link only during the review', async () => {
    const { id, submissionId } = await draft();
    const png = await sharp({
      create: { width: 8, height: 8, channels: 3, background: 'red' },
    })
      .png()
      .toBuffer();
    const upload = (file: Buffer) =>
      h
        .call(author, 'post', `${MINE}/${id}/proof`)
        .attach('file', file, 'x.pdf');
    await upload(Buffer.from('<script>')).expect(400);
    const answer = await upload(png).expect(200);
    expect(answer.body.hasProofFile).toBe(true);
    const [stored] = h.supabase.storedObjects();
    expect(stored.key).toMatch(/^private-files\/achievement-proofs\//);
    // A second file replaces the first.
    await upload(Buffer.from('%PDF-1.4\n%%EOF')).expect(200);
    expect(h.supabase.storedObjects()).toHaveLength(1);

    await submit(submissionId).expect(204);
    await upload(png).expect(422);
    expect(h.supabase.storedObjects()).toHaveLength(1);
    const link = await h
      .call(reviewer, 'get', `${ADMIN}/${id}/proof`)
      .expect(200);
    expect(link.body.url).toContain('token=');
    await h.call(author, 'get', `${ADMIN}/${id}/proof`).expect(403);
    await decide(submissionId, 'start-review').expect(200);
    await decide(submissionId, 'approve').expect(200);
    await h.call(reviewer, 'get', `${ADMIN}/${id}/proof`).expect(422);

    const { text } = await request(h.app.getHttpServer())
      .get(PUBLIC)
      .expect(200);
    const profile = await request(h.app.getHttpServer())
      .get(`/api/v1/members/${author.slug}`)
      .expect(200);
    const own = await h.call(author, 'get', `${MINE}/${id}`).expect(200);
    for (const body of [text, profile.text, own.text, answer.text]) {
      expect(body).not.toContain('achievement-proofs');
    }
    expect(text).not.toMatch(/proof|reviewedBy|memberId|@example/i);
    expect(profile.text).not.toMatch(/proof|reviewedBy/i);
  });

  it('lets the member hide one achievement everywhere, and keeps their other choices', async () => {
    const { id } = await publish();
    await publish({ title: 'Best paper', achievementDate: '2025-05-05' });
    await h
      .call(author, 'patch', `${MINE}/${id}/visibility`, { isPublic: false })
      .expect(200);
    // Saving another privacy switch must not bring it back.
    await h
      .call(author, 'patch', '/api/v1/me/profile', { privacy: { bio: false } })
      .expect(200);
    expect(await publicTitles()).toEqual(['Best paper']);
    const { body } = await request(h.app.getHttpServer()).get(
      `/api/v1/members/${author.slug}`,
    );
    expect(body.achievements).toHaveLength(1);
    expect(body.journey).toEqual([
      expect.objectContaining({
        kind: 'ACHIEVEMENT',
        title: 'Best paper',
        date: '2025-05-05',
      }),
    ]);
    await h
      .call(other, 'patch', `${MINE}/${id}/visibility`, { isPublic: true })
      .expect(404);
    await h
      .call(author, 'patch', `${MINE}/${id}/visibility`, { isPublic: true })
      .expect(200);
    expect(await publicTitles()).toHaveLength(2);
  });

  it('filters and pages the public list', async () => {
    await publish();
    await publish({ title: 'Older one', achievementDate: '2024-01-01' });
    expect(await publicTitles('?year=2024')).toEqual(['Older one']);
    expect(await publicTitles('?category=award')).toEqual([]);
    expect(
      await publicTitles(`?member=${author.slug}&category=hackathon`),
    ).toHaveLength(2);
    expect(await publicTitles('?member=nobody')).toEqual([]);
    const server = h.app.getHttpServer();
    const first = (await request(server).get(`${PUBLIC}?limit=1`)).body;
    expect(first).toMatchObject({
      total: 2,
      items: [{ author: { slug: author.slug, fullName: 'Ada Author' } }],
    });
    expect(await publicTitles(`?limit=1&cursor=${first.nextCursor}`)).toEqual([
      'Older one',
    ]);
    expect((await request(server).get(`${PUBLIC}/filters`)).body).toEqual({
      years: [2026, 2024],
      categories: [{ slug: 'hackathon', name: 'Hackathon' }],
      members: [{ slug: author.slug, name: 'Ada Author' }],
    });
    // Someone without a public profile is no longer shown either.
    const inactive = await h.prisma.membershipStatus.findUniqueOrThrow({
      where: { code: 'INACTIVE' },
    });
    await h.prisma.member.update({
      where: { id: author.memberId },
      data: { membershipStatusId: inactive.id },
    });
    expect(await publicTitles()).toEqual([]);
  });

  it('lets a reviewer correct the text, logged, and take it off the site and back', async () => {
    const { id, submissionId } = await draft();
    await submit(submissionId).expect(204);
    await h
      .call(reviewer, 'put', `${ADMIN}/${id}`, input({ rank: 'Champion' }))
      .expect(200);
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityId: id, action: 'UPDATE' },
    });
    expect(log.beforeData).toEqual({ rank: '1st place' });
    expect(log.afterData).toEqual({
      rank: 'Champion',
      subject: 'First place at BuildFest',
    });
    await decide(submissionId, 'start-review').expect(200);
    await decide(submissionId, 'approve').expect(200);
    const { publishedAt } = await h.prisma.achievement.findUniqueOrThrow({
      where: { id },
    });
    await decide(submissionId, 'archive').expect(200);
    expect(await publicTitles()).toEqual([]);
    await h.call(reviewer, 'put', `${ADMIN}/${id}`, input()).expect(422);
    await decide(submissionId, 'approve').expect(200);
    expect(await publicTitles()).toHaveLength(1);
    expect(
      (await h.prisma.achievement.findUniqueOrThrow({ where: { id } }))
        .publishedAt,
    ).toEqual(publishedAt);
  });

  it('records an official achievement for a member, public at once', async () => {
    const official = {
      ...input({ title: 'Chapter award' }),
      memberId: other.memberId,
    };
    await h.call(author, 'post', ADMIN, official).expect(403);
    await h.call(outside, 'post', ADMIN, official).expect(403);
    await h
      .call(reviewer, 'post', ADMIN, { ...official, memberId: author.userId })
      .expect(400);
    await h.call(reviewer, 'post', ADMIN, official).expect(201);
    expect(await publicTitles()).toEqual(['Chapter award']);
    const [mine] = (await h.call(other, 'get', MY_LIST)).body;
    expect(mine).toMatchObject({ title: 'Chapter award', status: 'APPROVED' });
  });

  it('discards a draft, never something that was submitted', async () => {
    const { id } = await draft();
    await h.call(author, 'delete', `${MINE}/${id}`).expect(204);
    expect((await h.call(author, 'get', MY_LIST)).body).toEqual([]);
    const second = await draft();
    await submit(second.submissionId).expect(204);
    await decide(second.submissionId, 'start-review').expect(200);
    await decide(second.submissionId, 'return', { feedback: 'Why?' }).expect(
      200,
    );
    await h.call(author, 'delete', `${MINE}/${second.id}`).expect(422);
  });

  it('finds by title and by author, and by state', async () => {
    const { submissionId } = await draft();
    await submit(submissionId).expect(204);
    const total = async (query: string) =>
      (await h.call(reviewer, 'get', `${QUEUE}?${query}`).expect(200)).body
        .total;
    expect(await total('search=buildfest')).toBe(1);
    expect(await total('search=ada')).toBe(1);
    expect(await total('search=nothing')).toBe(0);
    expect(await total('status=APPROVED')).toBe(0);
    expect(await total('type=ACHIEVEMENT&status=SUBMITTED')).toBe(1);
    await h.call(reviewer, 'get', `${QUEUE}?status=DRAFT`).expect(400);
  });
});
