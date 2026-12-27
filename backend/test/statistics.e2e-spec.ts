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
import pg from 'pg';
import { Clock } from '../src/common/clock.js';
import { STATISTICS_MAX_AGE_MS } from '../src/statistics/statistics.service.js';
import { StatisticsSignal } from '../src/statistics/statistics-signal.js';
import type { StatisticDto } from '../src/statistics/statistics.dto.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Impact numbers (plan.md Phase 40, ADR 0037).
const PUBLIC = '/api/v1/statistics/public';
const ADMIN = '/api/v1/admin/settings/statistics';

describe('Statistics', () => {
  let h: AdminHarness;
  let boss: TestUser;

  const user = async (slug: string, roles: string[]) => {
    const created = await createTestUser(h.prisma, {
      fullName: slug,
      slug,
      roles,
    });
    await h.signIn(created);
    return created;
  };
  const items = async (): Promise<StatisticDto[]> =>
    (await h.call(null, 'get', PUBLIC).expect(200)).body.items;
  const values = async () =>
    Object.fromEntries((await items()).map(({ key, value }) => [key, value]));
  const addEvent = async (categorySlug: string, isPublished = true) => {
    const category = await h.prisma.eventCategory.findUniqueOrThrow({
      where: { slug: categorySlug },
    });
    const title = `${categorySlug} ${isPublished}`;
    return h.prisma.event.create({
      data: {
        slug: title.replace(' ', '-'),
        title,
        categoryId: category.id,
        startAt: new Date('2026-03-01T04:00:00Z'),
        endAt: new Date('2026-03-01T08:00:00Z'),
        venue: 'Room 1',
        publishedAt: isPublished ? new Date() : null,
        createdBy: boss.userId,
        updatedBy: boss.userId,
      },
    });
  };

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    boss = await user('sue-super', ['MEMBER', 'SUPER_ADMIN']);
    h.app.get(StatisticsSignal).invalidate();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('shows zeros for an empty chapter', async () => {
    await h.prisma.member.deleteMany();
    expect(await items()).toEqual([
      { key: 'MEMBERS', label: 'Active members', value: 0 },
      { key: 'EVENTS', label: 'Events', value: 0 },
      { key: 'WORKSHOPS', label: 'Workshops', value: 0 },
      { key: 'PROJECTS', label: 'Projects', value: 0 },
      { key: 'PUBLICATIONS', label: 'Publications', value: 0 },
    ]);
  });

  it('counts active members and what is published', async () => {
    const former = await user('fay-former', ['MEMBER']);
    await h.prisma.member.update({
      where: { id: former.memberId! },
      data: { membershipStatus: { connect: { code: 'ALUMNI' } } },
    });
    const gone = await user('gil-gone', ['MEMBER']);
    await h.prisma.member.update({
      where: { id: gone.memberId! },
      data: { deletedAt: new Date() },
    });
    await addEvent('workshop');
    await addEvent('seminar');
    await addEvent('workshop', false);
    const archived = await addEvent('hackathon');
    await h.prisma.event.update({
      where: { id: archived.id },
      data: { deletedAt: new Date() },
    });
    expect(await values()).toEqual({
      MEMBERS: 1,
      EVENTS: 2,
      WORKSHOPS: 1,
      PROJECTS: 0,
      PUBLICATIONS: 0,
    });
  });

  it('asks the database nothing while the numbers are fresh (HOME-13)', async () => {
    const start = Date.now();
    const clock = jest.spyOn(h.app.get(Clock), 'now');
    clock.mockReturnValue(new Date(start));
    const before = await items();
    // Behind the back of every service.
    await addEvent('seminar');

    const query = jest.spyOn(pg.Client.prototype, 'query');
    for (let visit = 0; visit < 5; visit += 1) {
      expect(await items()).toEqual(before);
    }
    expect(query).not.toHaveBeenCalled();

    clock.mockReturnValue(new Date(start + STATISTICS_MAX_AGE_MS));
    expect((await values()).EVENTS).toBe(1);
    expect(query).toHaveBeenCalled();
  });

  it('counts again after a change through the services', async () => {
    const draft = await addEvent('workshop', false);
    expect(await values()).toMatchObject({ MEMBERS: 1, EVENTS: 0 });
    await h
      .call(boss, 'post', `/api/v1/admin/events/${draft.id}/publish`)
      .expect(200);
    expect(await values()).toMatchObject({ EVENTS: 1, WORKSHOPS: 1 });
    await h
      .call(boss, 'delete', `/api/v1/admin/events/${draft.id}`)
      .expect(204);
    expect(await values()).toMatchObject({ EVENTS: 0, WORKSHOPS: 0 });

    const { body } = await h
      .call(boss, 'post', '/api/v1/admin/members', {
        fullName: 'Ada Lovelace',
        status: 'ACTIVE',
      })
      .expect(201);
    expect((await values()).MEMBERS).toBe(2);
    await h
      .call(boss, 'delete', `/api/v1/admin/members/${body.id}`)
      .expect(204);
    expect((await values()).MEMBERS).toBe(1);
  });

  it('lets a Super Admin choose numbers, labels and order', async () => {
    const put = (body: object) => h.call(boss, 'put', ADMIN, body);
    const { body } = await put({
      items: [
        { key: 'EVENTS', label: ' Things we did ' },
        { key: 'MEMBERS', label: 'People' },
      ],
    }).expect(200);
    expect(body.hidden.map(({ key }: StatisticDto) => key)).toEqual([
      'WORKSHOPS',
      'PROJECTS',
      'PUBLICATIONS',
      'ACHIEVEMENTS',
    ]);
    expect(await items()).toEqual([
      { key: 'EVENTS', label: 'Things we did', value: 0 },
      { key: 'MEMBERS', label: 'People', value: 1 },
    ]);
    const logs = () =>
      h.prisma.auditLog.count({ where: { entityId: 'homepage.statistics' } });
    expect(await logs()).toBe(1);
    await put({
      items: [
        { key: 'EVENTS', label: 'Things we did' },
        { key: 'MEMBERS', label: 'People' },
      ],
    }).expect(200);
    expect(await logs()).toBe(1);

    await put({ items: [] }).expect(200);
    expect(await items()).toEqual([]);

    const event = { key: 'EVENTS', label: 'Events' };
    await put({ items: [event, event] }).expect(400);
    await put({ items: [{ key: 'EVENTS', label: ' ' }] }).expect(400);
    await put({ items: [{ key: 'MONEY', label: 'Money' }] }).expect(400);
    // A number is counted, never typed in.
    await put({ items: [{ ...event, value: 999 }] }).expect(400);
  });

  it('is configured by a Super Admin only', async () => {
    const exec = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    await h.call(null, 'get', ADMIN).expect(401);
    await h.call(exec, 'get', ADMIN).expect(403);
    await h.call(exec, 'put', ADMIN, { items: [] }).expect(403);
    await h.call(boss, 'get', ADMIN).expect(200);
  });
});
