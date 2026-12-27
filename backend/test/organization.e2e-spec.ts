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
import {
  seedEventCategories,
  seedOrganization,
  seedParticipationRoles,
} from '../prisma/seed.js';
import { Clock } from '../src/common/clock.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Committee API and member journey (plan.md Phase 25, ADR 0026).
const ADMIN = '/api/v1/admin/organization';
const NOW = new Date('2026-09-15T06:00:00.000Z');
interface Item {
  id: string;
  name: string;
  slug: string;
}

describe('Organization', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let mina: TestUser;
  let titles: Record<string, string>;
  let teams: Record<string, string>;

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
  const memberId = async (slug: string) =>
    (await h.prisma.member.findUniqueOrThrow({ where: { slug } })).id;
  const call = (
    method: 'post' | 'put' | 'patch' | 'delete',
    path: string,
    body?: object,
  ) => h.call(admin, method, `${ADMIN}${path}`, body);
  const all = async () => (await h.call(admin, 'get', ADMIN).expect(200)).body;
  const get = async (path: string) =>
    (await h.call(null, 'get', `/api/v1${path}`).expect(200)).body;
  const session = async (startDate: string, endDate: string) => {
    const { body } = await call('post', '/sessions', {
      startDate,
      endDate,
    }).expect(200);
    return (body.sessions as { id: string; startDate: string }[]).find(
      (one) => one.startDate === startDate,
    )!.id;
  };
  const assign = async (
    slug: string,
    title: string,
    sessionId: string,
    startDate: string,
    extra: object = {},
  ) =>
    call('post', '/positions', {
      memberId: await memberId(slug),
      titleId: titles[title],
      sessionId,
      startDate,
      ...extra,
    });

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedParticipationRoles(h.prisma);
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    await seedOrganization(h.prisma);
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    mina = await user('mina', ['MEMBER']);
    jest.spyOn(h.app.get(Clock), 'now').mockReturnValue(NOW);
    const lists = await all();
    const bySlug = (items: Item[]) =>
      Object.fromEntries(items.map(({ slug, id }) => [slug, id]));
    titles = bySlug(lists.titles);
    teams = bySlug(lists.teams);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('tells the journey of a member from records alone (PRD Phase 3 gate)', async () => {
    const past = await session('2024-07-01', '2025-06-30');
    const now = await session('2025-07-01', '2026-06-30');
    await call('post', `/sessions/${now}/current`).expect(200);
    await assign('mina', 'executive-member', past, '2024-07-01', {
      teamId: teams.media,
      endDate: '2025-06-30',
    }).then(({ status }) => expect(status).toBe(201));
    // Two at once in the second session (MEM-15).
    for (const title of ['general-secretary', 'media-secretary']) {
      await assign('mina', title, now, '2025-07-01').then(({ status }) =>
        expect(status).toBe(201),
      );
    }
    await seedEventCategories(h.prisma);
    const category = await h.prisma.eventCategory.findFirstOrThrow();
    const role = await h.prisma.eventParticipationRole.findUniqueOrThrow({
      where: { code: 'PARTICIPANT' },
    });
    const days = [
      '2024-08-10',
      '2025-01-20',
      '2025-09-05',
      '2026-02-14',
      '2026-05-01',
    ];
    // A draft is nobody's journey.
    for (const [index, day] of [...days, '2026-03-03'].entries()) {
      const event = await h.prisma.event.create({
        data: {
          slug: `event-${index}`,
          title: `Event ${index}`,
          categoryId: category.id,
          startAt: new Date(`${day}T04:00:00.000Z`),
          endAt: new Date(`${day}T06:00:00.000Z`),
          publishedAt: index < days.length ? NOW : null,
          createdBy: admin.userId,
          updatedBy: admin.userId,
        },
      });
      await h.prisma.eventParticipation.create({
        data: {
          eventId: event.id,
          memberId: await memberId('mina'),
          roleId: role.id,
          confirmedBy: admin.userId,
          confirmedAt: NOW,
        },
      });
    }

    const profile = await get('/members/mina');
    expect(
      profile.journey.map((entry: { date: string; title: string }) => [
        entry.date,
        entry.title,
      ]),
    ).toEqual([
      ['2024-07-01', 'Executive Member'],
      ['2024-08-10', 'Event 0'],
      ['2025-01-20', 'Event 1'],
      ['2025-07-01', 'General Secretary'],
      ['2025-07-01', 'Media Secretary'],
      ['2025-09-05', 'Event 2'],
      ['2026-02-14', 'Event 3'],
      ['2026-05-01', 'Event 4'],
    ]);
    expect(profile.positions).toHaveLength(3);
    expect(profile.positions[0]).toMatchObject({
      title: 'General Secretary',
      session: '2025-2026',
      endDate: null,
    });
    expect(profile.participations).toHaveLength(5);

    // The directory shows and filters by what is held now, not by what was.
    const [card] = (await get('/members?position=general-secretary')).items;
    expect(card.positions.map(({ title }: { title: string }) => title)).toEqual(
      ['General Secretary', 'Media Secretary'],
    );
    expect((await get('/members?position=executive-member')).total).toBe(0);
    expect((await get('/members?team=media')).total).toBe(0);
    expect((await get('/members/directory/filters')).positions).toEqual([
      { slug: 'general-secretary', name: 'General Secretary' },
      { slug: 'media-secretary', name: 'Media Secretary' },
    ]);

    // As an alumna: same address, found by what she once was (ALU-02, ALU-05).
    await h.prisma.member.update({
      where: { slug: 'mina' },
      data: {
        membershipStatus: { connect: { code: 'ALUMNI' } },
        alumniSince: new Date('2026-07-01'),
      },
    });
    expect((await get('/members/mina')).journey).toHaveLength(8);
    expect(await get('/alumni/filters')).toEqual({
      sessions: ['2025-2026', '2024-2025'],
      positions: [
        { slug: 'general-secretary', name: 'General Secretary' },
        { slug: 'media-secretary', name: 'Media Secretary' },
        { slug: 'executive-member', name: 'Executive Member' },
      ],
    });
    const alumni = await get(
      '/alumni?session=2024-2025&position=executive-member',
    );
    expect(alumni.items).toMatchObject([
      { slug: 'mina', alumniSince: '2026-07-01' },
    ]);
    expect(alumni.items[0].positions).toHaveLength(3);
    // Both filters must hold for the same position.
    expect(
      (await get('/alumni?session=2024-2025&position=general-secretary')).total,
    ).toBe(0);
  });

  it('hands over from one committee to the next and keeps the old one', async () => {
    await user('omar', ['MEMBER']);
    const old = await session('2024-07-01', '2025-06-30');
    await call('post', `/sessions/${old}/current`).expect(200);
    await assign('mina', 'chairperson', old, '2024-07-01');
    await assign('omar', 'treasurer', old, '2024-08-01');
    expect(
      (await get('/team')).members.map(({ title }: { title: string }) => title),
    ).toEqual(['Chairperson', 'Treasurer']);

    const next = await session('2025-07-01', '2026-06-30');
    // One of them had not begun yet: nobody's position ends.
    await call('post', `/sessions/${old}/end-positions`, {
      endDate: '2024-07-15',
    }).expect(400);
    expect(await h.prisma.position.count({ where: { endDate: null } })).toBe(2);
    expect(
      (
        await call('post', `/sessions/${old}/end-positions`, {
          endDate: '2025-06-30',
        }).expect(200)
      ).body,
    ).toEqual({ ended: 2 });
    await call('post', `/sessions/${next}/current`).expect(200);
    await assign('omar', 'chairperson', next, '2025-07-01');

    expect(await get('/team')).toMatchObject({
      session: '2025-2026',
      isCurrent: true,
      members: [{ name: 'omar', slug: 'omar', title: 'Chairperson' }],
      sessions: ['2025-2026', '2024-2025'],
    });
    // Someone who left the public pages stays in the record, without a link.
    await h.prisma.member.update({
      where: { slug: 'mina' },
      data: { membershipStatus: { connect: { code: 'INACTIVE' } } },
    });
    expect((await get('/team/2024-2025')).members).toEqual([
      expect.objectContaining({ name: 'mina', slug: null, photoUrl: null }),
      expect.objectContaining({ name: 'omar', slug: 'omar' }),
    ]);
    await h.call(null, 'get', '/api/v1/team/1999-2000').expect(404);
    expect(
      (await all()).sessions.filter(
        ({ isCurrent }: { isCurrent: boolean }) => isCurrent,
      ),
    ).toHaveLength(1);
  });

  it('checks a position and never lets it be held twice at once', async () => {
    const id = await session('2026-01-01', '2026-12-31');
    const bad = async (extra: object) =>
      expect(
        (await assign('mina', 'treasurer', id, '2026-01-01', extra)).status,
      ).toBe(400);
    await bad({ startDate: '2026-10-01' });
    await bad({ endDate: '2025-12-31' });
    await bad({ endDate: '2026-12-01' });
    await bad({ teamId: id });
    await bad({ memberId: id });
    const { body } = await assign('mina', 'treasurer', id, '2026-01-01');
    expect(body).toMatchObject({ session: { name: '2026' }, endDate: null });
    const again = await assign('mina', 'treasurer', id, '2026-02-01');
    expect([again.status, again.body.code]).toEqual([409, 'POSITION_EXISTS']);

    await call('post', `/positions/${body.id}/end`, {
      endDate: '2026-03-31',
    }).expect(200);
    const twice = await call('post', `/positions/${body.id}/end`, {
      endDate: '2026-04-30',
    }).expect(422);
    expect(twice.body.code).toBe('POSITION_ALREADY_ENDED');
    // Ended is not deleted (MEM-18), and the office may be taken up again.
    expect((await assign('mina', 'treasurer', id, '2026-05-01')).status).toBe(
      201,
    );
    const list = await h
      .call(
        admin,
        'get',
        `${ADMIN}/positions?memberId=${await memberId('mina')}`,
      )
      .expect(200);
    expect(list.body.total).toBe(2);
    const logs = await h.prisma.auditLog.findMany({
      where: { entityType: 'position', entityId: body.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(logs.map(({ action }) => action)).toEqual(['CREATE', 'UPDATE']);
    expect(logs[1].beforeData).toEqual({ endDate: null });
    expect(logs[1].afterData).toEqual({
      endDate: '2026-03-31',
      subject: 'mina, Treasurer',
    });
  });

  it('orders titles by the list, and only deletes what nothing refers to', async () => {
    const id = await session('2026-01-01', '2026-12-31');
    await call('post', `/sessions/${id}/current`).expect(200);
    await user('omar', ['MEMBER']);
    await assign('mina', 'general-secretary', id, '2026-01-01');
    await assign('omar', 'vice-chairperson', id, '2026-01-01');
    const order = async () =>
      (await get('/team')).members.map(({ name }: { name: string }) => name);
    expect(await order()).toEqual(['omar', 'mina']);
    await call('post', `/position-titles/${titles['general-secretary']}/move`, {
      direction: 'up',
    }).expect(200);
    expect(await order()).toEqual(['mina', 'omar']);

    const used = await call(
      'delete',
      `/position-titles/${titles['general-secretary']}`,
    ).expect(409);
    expect(used.body.code).toBe('ORGANIZATION_ITEM_IN_USE');
    await call('delete', `/sessions/${id}`).expect(409);
    await call('delete', `/position-titles/${titles.treasurer}`).expect(200);
    // Deleted by an admin stays deleted at the next seed.
    await seedOrganization(h.prisma);
    expect((await all()).titles).toHaveLength(7);

    await call('post', '/teams', { name: 'media' }).expect(409);
    const { body } = await call('post', '/teams', {
      name: 'Web Team',
      description: 'This site.',
    }).expect(200);
    expect(body.teams.at(-1)).toMatchObject({
      slug: 'web-team',
      description: 'This site.',
      positionCount: 0,
    });
    await call('patch', `/teams/${teams.media}`, {
      name: 'Media',
      isActive: false,
    }).expect(200);
    expect(
      (
        await assign('mina', 'media-secretary', id, '2026-01-01', {
          teamId: teams.media,
        })
      ).status,
    ).toBe(400);
    await call('post', '/nonsense', { name: 'Web Team' }).expect(404);
    await call('post', '/sessions', {
      startDate: '2026-02-01',
      endDate: '2026-11-30',
    }).expect(409);
  });

  it('is closed to everyone below an Executive Admin (MEM-17)', async () => {
    const department = await user(
      'dina',
      ['MEMBER', 'DEPARTMENT_ADMIN'],
      ['EVENTS'],
    );
    const id = await session('2026-01-01', '2026-12-31');
    const body = {
      memberId: await memberId('mina'),
      titleId: titles.chairperson,
      sessionId: id,
      startDate: '2026-01-01',
    };
    await h.call(null, 'post', `${ADMIN}/positions`, body).expect(401);
    await h.call(mina, 'post', `${ADMIN}/positions`, body).expect(403);
    await h.call(department, 'post', `${ADMIN}/positions`, body).expect(403);
    await h.call(department, 'get', ADMIN).expect(403);
    expect(await h.prisma.position.count()).toBe(0);
  });
});
