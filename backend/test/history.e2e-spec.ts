import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import sharp from 'sharp';
import type {
  AdminEntryDto,
  HistoryDto,
} from '../src/archive/history/dto/history.dto.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// History timeline (plan.md Phase 39, ADR 0036).
const ADMIN = '/api/v1/admin/history';
const PUBLIC = '/api/v1/history';

describe('History', () => {
  let h: AdminHarness;
  let admin: TestUser;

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
  const add = async (body: object = {}): Promise<AdminEntryDto> =>
    (
      await h
        .call(admin, 'post', ADMIN, {
          title: 'The chapter begins',
          entryDate: '2021-04-12',
          ...body,
        })
        .expect(201)
    ).body;
  const timeline = async (): Promise<HistoryDto> =>
    (await h.call(null, 'get', PUBLIC).expect(200)).body;
  const addEvent = async () => {
    const category = await h.prisma.eventCategory.findFirstOrThrow();
    return h.prisma.event.create({
      data: {
        slug: 'first-contest-2023',
        title: 'First Contest',
        categoryId: category.id,
        startAt: new Date('2023-03-01T04:00:00Z'),
        endAt: new Date('2023-03-01T08:00:00Z'),
        venue: 'Room 1',
        publishedAt: new Date(),
        createdBy: admin.userId,
        updatedBy: admin.userId,
      },
    });
  };
  const addAchievement = async (memberId: string) => {
    const category = await h.prisma.achievementCategory.findFirstOrThrow();
    return h.prisma.achievement.create({
      data: {
        memberId,
        title: 'First Prize',
        categoryId: category.id,
        achievementDate: new Date('2023-06-01'),
        status: 'APPROVED',
      },
    });
  };
  const addSession = (startYear: number, isCurrent = false) =>
    h.prisma.session.create({
      data: {
        name: `${startYear}-${startYear + 1}`,
        startYear,
        endYear: startYear + 1,
        startDate: new Date(`${startYear}-07-01`),
        endDate: new Date(`${startYear + 1}-06-30`),
        isCurrent,
      },
    });

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('is empty without entries and committees', async () => {
    expect(await timeline()).toEqual({ years: [] });
  });

  it('groups by year, the earliest first, and skips a year with nothing', async () => {
    await add({ title: 'Late in the year', entryDate: '2021-12-31' });
    await add();
    await add({ title: 'Much later', entryDate: '2025-01-01' });
    await addSession(2023, true);
    // Nobody served in it yet, so it has no page to go to.
    await addSession(2019);
    expect(
      (await timeline()).years.map(({ year, sessions, entries }) => [
        year,
        sessions,
        entries.map(({ title }) => title),
      ]),
    ).toEqual([
      [2021, [], ['The chapter begins', 'Late in the year']],
      [2023, ['2023-2024'], []],
      [2025, [], ['Much later']],
    ]);
  });

  it('links to records, and to none the public may not see', async () => {
    const event = await addEvent();
    const winner = await user('wanda-winner', ['MEMBER']);
    const prize = await addAchievement(winner.memberId!);
    const session = await addSession(2022, true);
    const { id, links } = await add({
      eventId: event.id,
      achievementId: prize.id,
      sessionId: session.id,
    });
    expect(links.every(({ isPublic }) => isPublic)).toBe(true);
    const shown = async () => {
      const { years } = await timeline();
      const entry = years.flatMap((year) => year.entries)[0];
      expect(Object.keys(entry).sort()).toEqual([
        'description',
        'entryDate',
        'id',
        'imageUrl',
        'links',
        'title',
      ]);
      return entry.links;
    };
    expect(await shown()).toEqual([
      {
        kind: 'EVENT',
        title: 'First Contest',
        key: event.slug,
        member: null,
      },
      { kind: 'SESSION', title: '2022-2023', key: '2022-2023', member: null },
      {
        kind: 'ACHIEVEMENT',
        title: 'First Prize',
        key: prize.id,
        member: 'wanda-winner',
      },
    ]);

    await h.prisma.event.update({
      where: { id: event.id },
      data: { deletedAt: new Date() },
    });
    await h.prisma.member.update({
      where: { id: winner.memberId! },
      data: { privacySettings: { hiddenAchievements: [prize.id] } },
    });
    expect((await shown()).map(({ kind }) => kind)).toEqual(['SESSION']);

    // Still editable, although the event could not be chosen again.
    const { body } = await h
      .call(admin, 'patch', `${ADMIN}/${id}`, {
        title: 'Renamed',
        eventId: event.id,
      })
      .expect(200);
    expect(
      body.links.map((link: { isPublic: boolean }) => link.isPublic),
    ).toEqual([false, true, false]);
    await h
      .call(admin, 'post', ADMIN, {
        title: 'Another',
        entryDate: '2023-01-01',
        eventId: event.id,
      })
      .expect(400);
  });

  it('offers only published records', async () => {
    const event = await addEvent();
    const options = (query: string) =>
      h.call(admin, 'get', `${ADMIN}/link-options?${query}`);
    const { body } = await options('kind=EVENT&search=contest').expect(200);
    expect(body).toEqual([{ id: event.id, title: event.title, year: 2023 }]);
    for (const kind of ['PROJECT', 'ACHIEVEMENT', 'PUBLICATION', 'SESSION']) {
      expect((await options(`kind=${kind}`).expect(200)).body).toEqual([]);
    }
    await options('kind=MEMBER').expect(400);
  });

  it('keeps the year with the date, and checks what it is given', async () => {
    const { id } = await add();
    await h
      .call(admin, 'patch', `${ADMIN}/${id}`, { entryDate: '2024-02-29' })
      .expect(200);
    expect((await timeline()).years.map(({ year }) => year)).toEqual([2024]);
    const post = (body: object) => h.call(admin, 'post', ADMIN, body);
    await post({ title: 'No date' }).expect(400);
    await post({ title: 'Bad date', entryDate: '2023-02-30' }).expect(400);
    await post({ title: 'Too old', entryDate: '1850-01-01' }).expect(400);
    await post({
      title: 'Unknown field',
      entryDate: '2023-01-01',
      year: 1,
    }).expect(400);
  });

  it('stores a picture without metadata and drops the one before', async () => {
    const { id } = await add();
    const picture = await sharp({
      create: { width: 40, height: 30, channels: 3, background: '#abcdef' },
    })
      .withExif({ IFD0: { Make: 'SecretCamera' } })
      .jpeg()
      .toBuffer();
    const upload = (data: Buffer) =>
      h
        .call(admin, 'post', `${ADMIN}/${id}/image`)
        .attach('file', data, 'a.jpg');
    await upload(picture).expect(200);
    const first = h.supabase.storedObjects();
    expect(first[0].key).toMatch(/^public-assets\/history\//);
    expect(first[0].data.includes('SecretCamera')).toBe(false);
    await upload(picture).expect(200);
    expect(h.supabase.storedObjects()).toHaveLength(1);
    expect(h.supabase.storedObjects()[0].key).not.toBe(first[0].key);
    await upload(Buffer.from('not a picture')).expect(400);
    await h.call(admin, 'delete', `${ADMIN}/${id}/image`).expect(200);
    expect(h.supabase.storedObjects()).toEqual([]);
  });

  it('goes and comes back, and every step is on record', async () => {
    const { id } = await add();
    await h
      .call(admin, 'patch', `${ADMIN}/${id}`, { title: 'It begins' })
      .expect(200);
    await h.call(admin, 'delete', `${ADMIN}/${id}`).expect(204);
    expect((await timeline()).years).toEqual([]);
    await h
      .call(admin, 'patch', `${ADMIN}/${id}`, { title: 'x y z' })
      .expect(404);
    const removed = await h.call(admin, 'get', `${ADMIN}?removed=true`);
    expect(removed.body.total).toBe(1);
    await h.call(admin, 'post', `${ADMIN}/${id}/restore`).expect(200);
    expect((await timeline()).years).toHaveLength(1);
    const search = await h.call(admin, 'get', `${ADMIN}?search=2021`);
    expect(search.body.total).toBe(1);

    const log = await h.prisma.auditLog.findMany({
      where: { entityType: 'history_entry' },
      orderBy: { createdAt: 'asc' },
    });
    expect(log.map(({ action }) => action)).toEqual([
      'CREATE',
      'UPDATE',
      'DELETE',
      'RESTORE',
    ]);
  });

  it('is for the history section only', async () => {
    const keeper = await user('hana', ['DEPARTMENT_ADMIN'], ['HISTORY']);
    const other = await user('eve', ['DEPARTMENT_ADMIN'], ['EVENTS']);
    const member = await user('max', ['MEMBER']);
    await h.call(null, 'get', ADMIN).expect(401);
    await h.call(member, 'get', ADMIN).expect(403);
    const denied = await h.call(other, 'get', ADMIN).expect(403);
    expect(denied.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
    await h.call(keeper, 'get', ADMIN).expect(200);
  });
});
