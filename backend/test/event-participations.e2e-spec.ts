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
import { seedEventCategories, seedParticipationRoles } from '../prisma/seed.js';
import { Clock } from '../src/common/clock.js';
import { EmailService } from '../src/notifications/email/email.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Event participation API (plan.md Phase 24, ADR 0025) and the whole life of an event.
const PUBLIC = '/api/v1/events';
const ADMIN = '/api/v1/admin/events';
const UNKNOWN = '99999999-9999-4999-8999-999999999999';

describe('Event participations', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let categoryId: string;
  let event: { id: string; slug: string };
  let now: Date;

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
  const path = () => `${ADMIN}/${event.id}/participations`;
  const add = (role: string, people: object[], by: TestUser | null = admin) =>
    h.call(by, 'post', path(), { role, people });
  const list = async (query = '') =>
    (await h.call(admin, 'get', `${path()}${query}`).expect(200)).body;
  const publicEvent = async () =>
    (await h.call(null, 'get', `${PUBLIC}/${event.slug}`).expect(200)).body;
  const register = (n: number, as: TestUser | null = null, email?: string) =>
    h.call(as, 'post', `${PUBLIC}/${event.slug}/registrations`, {
      name: `Person ${n}`,
      email: email ?? `person${n}@example.org`,
      elapsedMs: 9000,
    });

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedParticipationRoles(h.prisma);
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    await h.prisma.eventCategory.deleteMany();
    await seedEventCategories(h.prisma);
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    now = new Date('2026-06-15T06:00:00.000Z');
    jest.spyOn(h.app.get(Clock), 'now').mockImplementation(() => now);
    jest.spyOn(h.app.get(EmailService), 'trySend').mockResolvedValue(undefined);
    ({ id: categoryId } = await h.prisma.eventCategory.findFirstOrThrow());
    event = (
      await h
        .call(admin, 'post', ADMIN, {
          title: 'Intro to Rust',
          categoryId,
          startAt: '2026-07-01T10:00:00+06:00',
          endAt: '2026-07-01T13:00:00+06:00',
          venue: 'Room 301',
        })
        .expect(201)
    ).body;
    await h.call(admin, 'post', `${ADMIN}/${event.id}/publish`).expect(200);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(async () => {
    await stopAdminHarness(h);
  });

  it('carries an event from draft to completed with its people (prd.md §593)', async () => {
    const member = await user('mina', ['MEMBER']);
    await h
      .call(admin, 'put', `${ADMIN}/${event.id}/registration`, {
        isEnabled: true,
        openAt: null,
        closeAt: '2026-06-30T10:00:00+06:00',
        capacity: null,
        fields: [],
      })
      .expect(200);
    expect(await publicEvent()).toMatchObject({
      status: 'UPCOMING',
      registration: { status: 'OPEN' },
      participantCount: 0,
      participants: null,
    });
    await register(1, member).expect(204);
    await register(2).expect(204);
    await register(3).expect(204);

    now = new Date('2026-06-30T12:00:00.000Z');
    expect((await publicEvent()).registration.status).toBe('CLOSED');
    now = new Date('2026-07-01T05:00:00.000Z');
    expect((await publicEvent()).status).toBe('ONGOING');

    // Registering is not taking part (EVT-18).
    expect((await list()).total).toBe(0);
    const registrations = (
      await h
        .call(admin, 'get', `${ADMIN}/${event.id}/registrations?sort=oldest`)
        .expect(200)
    ).body.items as { id: string }[];
    const confirm = (ids: string[], role = 'PARTICIPANT') =>
      h.call(admin, 'post', `${path()}/from-registrations`, {
        role,
        registrationIds: ids,
      });
    const came = registrations.slice(0, 2).map(({ id }) => id);
    expect((await confirm(came).expect(200)).body).toEqual({
      added: 2,
      skipped: 0,
    });
    // Repeating it, with one more, adds only that one.
    expect(
      (await confirm(registrations.map(({ id }) => id)).expect(200)).body,
    ).toEqual({ added: 1, skipped: 2 });

    now = new Date('2026-07-02T05:00:00.000Z');
    expect(await publicEvent()).toMatchObject({
      status: 'COMPLETED',
      participantCount: 3,
      participants: null,
    });
    const { items } = await list();
    expect(items).toEqual([
      expect.objectContaining({
        memberId: await memberId('mina'),
        name: 'mina',
        email: null,
        role: { code: 'PARTICIPANT', name: 'Participant' },
      }),
      expect.objectContaining({
        memberId: null,
        name: 'Person 2',
        email: 'person2@example.org',
      }),
      expect.objectContaining({ name: 'Person 3' }),
    ]);
    const after = (
      await h
        .call(admin, 'get', `${ADMIN}/${event.id}/registrations`)
        .expect(200)
    ).body.items;
    expect(after[0].confirmedRoles).toEqual(['Participant']);
    // No member record was invented for a guest (EVT-23).
    expect(
      await h.prisma.member.count({ where: { fullName: 'Person 2' } }),
    ).toBe(0);
  });

  it('recognises a member who registered signed out by their address', async () => {
    await user('mina', ['MEMBER']);
    const mina = await h.prisma.member.update({
      where: { slug: 'mina' },
      data: { email: 'Mina@Example.org' },
    });
    await h
      .call(admin, 'put', `${ADMIN}/${event.id}/registration`, {
        isEnabled: true,
        openAt: null,
        closeAt: null,
        capacity: null,
        fields: [],
      })
      .expect(200);
    await register(1, null, 'mina@example.org').expect(204);
    const [row] = await h.prisma.eventRegistration.findMany();
    await h
      .call(admin, 'post', `${path()}/from-registrations`, {
        role: 'PARTICIPANT',
        registrationIds: [row.id],
      })
      .expect(200);
    expect((await list()).items).toMatchObject([{ memberId: mina.id }]);
  });

  it('adds members and external people, all or nobody', async () => {
    await user('mina', ['MEMBER']);
    const mina = { memberId: await memberId('mina') };
    const guest = { name: 'Dr. Guest', email: 'Guest@Example.org' };
    await add('JUDGE', [mina, guest]).expect(200);
    // Another role is another record; the same one is not.
    await add('MENTOR', [mina]).expect(200);
    const repeated = await add('JUDGE', [
      { name: 'Someone New' },
      { ...guest, email: 'guest@example.org' },
    ]).expect(409);
    expect(repeated.body.code).toBe('EVENT_PARTICIPATION_EXISTS');
    await add('JUDGE', [mina, mina]).expect(409);
    await add('JUDGE', [{ memberId: UNKNOWN }]).expect(400);
    await add('JUDGE', [{ email: 'x@example.org' }]).expect(400);
    await add('WIZARD', [{ name: 'Someone' }]).expect(400);
    await add('JUDGE', []).expect(400);
    expect((await list()).total).toBe(3);
    // Two people, one of them with two roles.
    expect((await publicEvent()).participantCount).toBe(2);
    expect((await list('?role=MENTOR')).total).toBe(1);
    expect((await list('?search=guest')).items[0].name).toBe('Dr. Guest');
  });

  it('keeps one record when two admins confirm at the same moment', async () => {
    await user('mina', ['MEMBER']);
    const mina = { memberId: await memberId('mina') };
    const answers = await Promise.all(
      Array.from({ length: 6 }, () => add('PARTICIPANT', [mina])),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([
      200, 409, 409, 409, 409, 409,
    ]);
    expect(await h.prisma.eventParticipation.count()).toBe(1);
  });

  it('changes roles together, takes one back and writes both down', async () => {
    await add('PARTICIPANT', [{ name: 'Ann One' }, { name: 'Bob Two' }]).expect(
      200,
    );
    const ids = (await list()).items.map(({ id }: { id: string }) => id);
    const change = (participationIds: string[], role = 'VOLUNTEER') =>
      h.call(admin, 'patch', `${path()}/role`, { role, participationIds });
    await change([...ids, UNKNOWN]).expect(404);
    expect((await list('?role=VOLUNTEER')).total).toBe(0);
    await change(ids).expect(204);
    expect((await list('?role=VOLUNTEER')).total).toBe(2);

    await h.call(admin, 'delete', `${path()}/${ids[0]}`).expect(204);
    await h.call(admin, 'delete', `${path()}/${ids[0]}`).expect(404);
    expect((await publicEvent()).participantCount).toBe(1);
    // Out of sight, not gone.
    expect(await h.prisma.eventParticipation.count()).toBe(2);
    const logs = await h.prisma.auditLog.findMany({
      where: { entityId: event.id },
      orderBy: { createdAt: 'desc' },
      take: 2,
    });
    expect(logs.map(({ afterData }) => afterData)).toEqual([
      { subject: 'Intro to Rust', participants: [] },
      {
        subject: 'Intro to Rust',
        participants: ['Ann One (Volunteer)', 'Bob Two (Volunteer)'],
      },
    ]);
  });

  it('names only members with a public profile, and only when told to (EVT-12)', async () => {
    await user('mina', ['MEMBER']);
    await user('hidden', ['MEMBER']);
    const people = await Promise.all(
      ['mina', 'hidden'].map(async (slug) => ({
        memberId: await memberId(slug),
      })),
    );
    await h.prisma.member.update({
      where: { slug: 'hidden' },
      data: { membershipStatus: { connect: { code: 'INACTIVE' } } },
    });
    await add('PARTICIPANT', [
      ...people,
      { name: 'Private Guest', email: 'private@example.org' },
    ]).expect(200);
    await add('SPEAKER', [people[0]]).expect(200);
    await h
      .call(admin, 'patch', `${ADMIN}/${event.id}`, { showParticipants: true })
      .expect(200);
    const shown = await publicEvent();
    expect(shown.participantCount).toBe(3);
    expect(shown.participants).toEqual([
      {
        slug: 'mina',
        fullName: 'mina',
        photoUrl: null,
        roles: [
          { code: 'PARTICIPANT', name: 'Participant' },
          { code: 'SPEAKER', name: 'Speaker' },
        ],
      },
    ]);
    const text = JSON.stringify(shown);
    expect(text).not.toContain('Private Guest');
    expect(text).not.toContain('private@example.org');
    expect(text).not.toContain('hidden');
  });

  it('is only for admins of the events section', async () => {
    const plain = await user('plain', ['MEMBER']);
    const outside = await user(
      'outside',
      ['MEMBER', 'DEPARTMENT_ADMIN'],
      ['GALLERY'],
    );
    const inside = await user(
      'inside',
      ['MEMBER', 'DEPARTMENT_ADMIN'],
      ['EVENTS'],
    );
    const body = [{ name: 'Ann One' }];
    await add('JUDGE', body, null).expect(401);
    await add('JUDGE', body, plain).expect(403);
    expect((await add('JUDGE', body, outside).expect(403)).body.code).toBe(
      'RESOURCE_OUTSIDE_ADMIN_SCOPE',
    );
    await add('JUDGE', body, inside).expect(200);
    await h.call(plain, 'get', path()).expect(403);
  });
});
