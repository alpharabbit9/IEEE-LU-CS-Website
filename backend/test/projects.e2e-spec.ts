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
import {
  seedAchievementCategories,
  seedProjectCategories,
} from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

const MINE = '/api/v1/me/projects';
const MY_LIST = '/api/v1/me/submissions';
const QUEUE = '/api/v1/admin/submissions';
const ADMIN = '/api/v1/admin/projects';
const PUBLIC = '/api/v1/projects';

interface Card {
  slug: string;
  title: string;
}

/** Phase 35 (plan.md): projects and their teams (ADR 0033). */
describe('projects', () => {
  let h: AdminHarness;
  let author: TestUser;
  let other: TestUser;
  let reviewer: TestUser;
  let scoped: TestUser;
  let outside: TestUser;
  let types: Map<string, string>;

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedProjectCategories(h.prisma);
    types = new Map(
      (await h.prisma.projectCategory.findMany()).map(({ slug, id }) => [
        slug,
        id,
      ]),
    );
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
    scoped = await user('Sami Scoped', ['DEPARTMENT_ADMIN'], ['PROJECTS']);
    outside = await user('Oli Outside', ['DEPARTMENT_ADMIN'], ['ACHIEVEMENTS']);
    for (const one of [author, other, reviewer, scoped, outside]) {
      await h.signIn(one);
    }
  });

  const input = (over: object = {}) => ({
    title: 'Line-following robot',
    summary: 'A small robot that finds its way around a track.',
    description: 'First part.\n\nSecond part.',
    categoryId: types.get('hardware'),
    repoUrl: 'https://github.com/example/robot',
    demoUrl: null,
    startedAt: '2025-01-10',
    completedAt: '2025-06-01',
    techStack: ['Arduino', 'C++'],
    team: [
      { memberId: author.memberId, role: 'Hardware' },
      { externalName: 'Eve External' },
    ],
    ...over,
  });
  const draft = async (over: object = {}, user = author) =>
    (await h.call(user, 'post', MINE, input(over)).expect(201)).body as {
      id: string;
      slug: string;
      submissionId: string;
    };
  const submit = (submissionId: string, user = author) =>
    h.call(user, 'post', `${MY_LIST}/${submissionId}/submit`);
  const decide = (submissionId: string, step: string, user = reviewer) =>
    h.call(user, 'post', `${QUEUE}/${submissionId}/${step}`);
  const publish = async (over: object = {}, user = author) => {
    const made = await draft(over, user);
    await submit(made.submissionId, user).expect(204);
    await decide(made.submissionId, 'start-review').expect(200);
    await decide(made.submissionId, 'approve').expect(200);
    return made;
  };
  const read = (path: string) => request(h.app.getHttpServer()).get(path);
  const titles = async (query = '') =>
    ((await read(`${PUBLIC}${query}`).expect(200)).body.items as Card[]).map(
      ({ title }) => title,
    );
  const png = () =>
    sharp({
      create: { width: 8, height: 8, channels: 3, background: 'red' },
    })
      .png()
      .toBuffer();

  it('shows the whole project once approved, members linked and others by name', async () => {
    const { slug, id } = await publish();
    const { body, text } = await read(PUBLIC).expect(200);
    expect(body).toEqual({
      items: [
        {
          slug,
          title: 'Line-following robot',
          summary: 'A small robot that finds its way around a track.',
          description: 'First part.\n\nSecond part.',
          category: { slug: 'hardware', name: 'Hardware' },
          coverUrl: null,
          repoUrl: 'https://github.com/example/robot',
          demoUrl: null,
          startedAt: '2025-01-10',
          completedAt: '2025-06-01',
          techStack: ['Arduino', 'C++'],
          team: [
            {
              slug: 'ada-author',
              fullName: 'Ada Author',
              photoUrl: null,
              role: 'Hardware',
            },
            {
              slug: null,
              fullName: 'Eve External',
              photoUrl: null,
              role: null,
            },
          ],
        },
      ],
      nextCursor: null,
      total: 1,
    });
    expect(text).not.toContain(author.memberId);
    expect(text).not.toContain(id);
    // Nobody became a member by being named (AGENTS.md §9).
    expect(
      await h.prisma.member.count({ where: { fullName: 'Eve External' } }),
    ).toBe(0);
  });

  it('is nowhere before approval, and gone again once archived', async () => {
    const { submissionId } = await draft();
    expect(await titles()).toEqual([]);
    await submit(submissionId).expect(204);
    await decide(submissionId, 'start-review').expect(200);
    expect(await titles()).toEqual([]);
    await decide(submissionId, 'approve').expect(200);
    expect(await titles()).toHaveLength(1);
    await decide(submissionId, 'archive').expect(200);
    expect(await titles()).toEqual([]);
    expect((await read(`${PUBLIC}/filters`)).body).toEqual({
      years: [],
      categories: [],
      members: [],
    });
  });

  it('comes back with feedback and goes out again, edited', async () => {
    const { id, submissionId } = await draft();
    await submit(submissionId).expect(204);
    await h.call(author, 'put', `${MINE}/${id}`, input()).expect(422);
    await decide(submissionId, 'start-review').expect(200);
    await h
      .call(reviewer, 'post', `${QUEUE}/${submissionId}/return`, {
        feedback: 'Name the whole team.',
      })
      .expect(200);
    const mine = await h.call(author, 'get', `${MINE}/${id}`).expect(200);
    expect(mine.body).toMatchObject({
      status: 'RETURNED',
      feedback: 'Name the whole team.',
      team: [
        { memberId: author.memberId, name: 'Ada Author', role: 'Hardware' },
        { memberId: null, name: 'Eve External', role: null },
      ],
    });
    // The order of the team is what was sent, also when it changes.
    const edited = await h
      .call(
        author,
        'put',
        `${MINE}/${id}`,
        input({
          team: [
            { memberId: other.memberId },
            { memberId: author.memberId, role: 'Hardware' },
          ],
        }),
      )
      .expect(200);
    expect(edited.body.team.map(({ name }: { name: string }) => name)).toEqual([
      'Omar Other',
      'Ada Author',
    ]);
    await submit(submissionId).expect(204);
  });

  it('filters by category, year and anybody in the team', async () => {
    await publish({ title: 'Robot' });
    await publish({
      title: 'Going on',
      categoryId: types.get('software'),
      startedAt: '2026-02-01',
      completedAt: null,
      team: [{ memberId: author.memberId }, { memberId: other.memberId }],
    });
    expect(await titles('?category=software')).toEqual(['Going on']);
    expect(await titles('?year=2025')).toEqual(['Robot']);
    expect(await titles('?year=2026')).toEqual(['Going on']);
    expect(await titles('?member=omar-other')).toEqual(['Going on']);
    expect(await titles('?member=nobody')).toEqual([]);
    expect(
      (await read('/api/v1/members/ada-author/projects').expect(200)).body
        .total,
    ).toBe(2);
    const first = (await read(`${PUBLIC}?limit=1`).expect(200)).body;
    expect(await titles(`?limit=1&cursor=${first.nextCursor}`)).toEqual([
      'Robot',
    ]);
    expect((await read(`${PUBLIC}/filters`)).body).toEqual({
      years: [2026, 2025],
      categories: [
        { slug: 'software', name: 'Software' },
        { slug: 'hardware', name: 'Hardware' },
      ],
      members: [
        { slug: 'ada-author', name: 'Ada Author' },
        { slug: 'omar-other', name: 'Omar Other' },
      ],
    });
  });

  it('can be the project behind an achievement, as long as it is public', async () => {
    await seedAchievementCategories(h.prisma);
    const { id, slug, submissionId } = await publish();
    const category = await h.prisma.achievementCategory.findFirstOrThrow();
    const achievement = (over: object = {}) => ({
      title: 'Best robot',
      categoryId: category.id,
      achievementDate: '2025-07-01',
      projectId: id,
      ...over,
    });
    const send = (user: TestUser, body: object) =>
      h.call(user, 'post', '/api/v1/me/achievements', body);
    expect(
      (await h.call(author, 'get', `${MINE}/options`).expect(200)).body,
    ).toEqual([{ id, title: 'Line-following robot' }]);
    expect((await h.call(other, 'get', `${MINE}/options`)).body).toEqual([]);
    // Not in the team, and not published.
    await send(other, achievement()).expect(400);
    const { id: hidden } = await draft({ title: 'Secret plan' });
    await send(author, achievement({ projectId: hidden })).expect(400);

    const official = await h
      .call(reviewer, 'post', '/api/v1/admin/achievements', {
        ...achievement(),
        memberId: author.memberId,
      })
      .expect(201);
    const project = async () =>
      (await read('/api/v1/achievements').expect(200)).body.items[0].project;
    expect(await project()).toEqual({ slug, title: 'Line-following robot' });
    await decide(submissionId, 'archive').expect(200);
    expect(await project()).toBeNull();
    // The database keeps the achievement should a project ever be removed for good.
    await h.prisma.project.delete({ where: { id } });
    expect(
      await h.prisma.achievement.findUniqueOrThrow({
        where: { id: official.body.id },
      }),
    ).toMatchObject({ projectId: null });
  });

  it('has a cover the author can set, replace and remove', async () => {
    const { id, submissionId } = await draft();
    const cover = async (user = author) =>
      h
        .call(user, 'post', `${MINE}/${id}/cover`)
        .attach('file', await png(), 'x.png');
    expect((await cover()).body.coverUrl).toContain('/public-assets/projects/');
    expect((await cover()).status).toBe(200);
    expect(h.supabase.storedObjects()).toHaveLength(1);
    expect((await cover(other)).status).toBe(404);
    await h.call(author, 'delete', `${MINE}/${id}/cover`).expect(200);
    expect(h.supabase.storedObjects()).toHaveLength(0);
    await submit(submissionId).expect(204);
    expect((await cover()).status).toBe(422);
    expect(h.supabase.storedObjects()).toHaveLength(0);
  });

  it('is corrected by its reviewer, on record and at the same address', async () => {
    const { id, slug } = await publish();
    await h.call(author, 'put', `${ADMIN}/${id}`, input()).expect(403);
    await h.call(outside, 'put', `${ADMIN}/${id}`, input()).expect(403);
    const { body } = await h
      .call(scoped, 'put', `${ADMIN}/${id}`, input({ title: 'Robot, again' }))
      .expect(200);
    expect(body).toMatchObject({ slug, title: 'Robot, again' });
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityType: 'project', entityId: id, action: 'UPDATE' },
    });
    expect(log.beforeData).toEqual({ title: 'Line-following robot' });
    expect(log.afterData).toEqual({
      title: 'Robot, again',
      subject: 'Robot, again',
    });
  });

  it('checks the form', async () => {
    const cases: [object, string][] = [
      [{ team: [] }, 'team'],
      [{ team: [{ role: 'Nobody' }] }, 'team'],
      [{ team: [{ memberId: author.memberId, externalName: 'Ada' }] }, 'team'],
      [
        {
          team: [{ memberId: author.memberId }, { memberId: author.memberId }],
        },
        'team',
      ],
      [{ team: [{ memberId: types.get('other') }] }, 'team'],
      [{ categoryId: author.memberId }, 'categoryId'],
      [{ repoUrl: 'javascript:alert(1)' }, 'repoUrl'],
      [{ completedAt: '2024-12-31' }, 'completedAt'],
      [{ startedAt: '2999-01-01', completedAt: null }, 'startedAt'],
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
    expect(await h.prisma.project.count()).toBe(0);
    const { submissionId } = await draft({
      startedAt: null,
      completedAt: null,
    });
    expect((await submit(submissionId).expect(400)).body.details[0].field).toBe(
      'startedAt',
    );
  });

  it('finds colleagues by name, with nothing private', async () => {
    await h.prisma.member.update({
      where: { id: other.memberId },
      data: { batch: '61', privacySettings: { batch: false } },
    });
    const find = (search: string) =>
      h.call(author, 'get', `/api/v1/me/member-options?search=${search}`);
    expect((await find('omar').expect(200)).body).toEqual([
      {
        id: other.memberId,
        fullName: 'Omar Other',
        department: null,
        batch: null,
        photoUrl: null,
      },
    ]);
    expect((await find('').expect(200)).body).toEqual([]);
    await h.call(null, 'get', '/api/v1/me/member-options').expect(401);
  });
});
