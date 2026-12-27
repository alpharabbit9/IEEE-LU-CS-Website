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
import { seedEventCategories } from '../prisma/seed.js';
import { Clock } from '../src/common/clock.js';
import { EmailService } from '../src/notifications/email/email.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Event registration API (plan.md Phase 22, ADR 0024).
const PUBLIC = '/api/v1/events';
const ADMIN = '/api/v1/admin/events';
const NOW = new Date('2026-06-15T06:00:00.000Z');
const FIELDS = [
  { key: 'studentId', isEnabled: true, isRequired: true },
  { key: 'department', isEnabled: true, isRequired: false },
  { key: 'batch', isEnabled: false, isRequired: false },
  { key: 'phone', isEnabled: false, isRequired: false },
];

describe('Event registrations', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let event: { id: string; slug: string };
  let send: jest.SpiedFunction<EmailService['trySend']>;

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
  const configure = (change: object = {}, by = admin) =>
    h.call(by, 'put', `${ADMIN}/${event.id}/registration`, {
      isEnabled: true,
      openAt: null,
      closeAt: null,
      capacity: null,
      fields: FIELDS,
      ...change,
    });
  const person = (n: number | string, extra: object = {}) => ({
    name: `Person ${n}`,
    email: `person${n}@example.org`,
    studentId: `ID-${n}`,
    elapsedMs: 9000,
    ...extra,
  });
  const register = (body: object, as: TestUser | null = null) =>
    h.call(as, 'post', `${PUBLIC}/${event.slug}/registrations`, body);
  const state = async () =>
    (
      await h
        .call(null, 'get', `${PUBLIC}/${event.slug}/registration`)
        .expect(200)
    ).body;
  const list = async (query = '') =>
    (
      await h
        .call(admin, 'get', `${ADMIN}/${event.id}/registrations${query}`)
        .expect(200)
    ).body;

  beforeAll(async () => {
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    await h.prisma.eventCategory.deleteMany();
    await seedEventCategories(h.prisma);
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
    jest.spyOn(h.app.get(Clock), 'now').mockReturnValue(NOW);
    send = jest
      .spyOn(h.app.get(EmailService), 'trySend')
      .mockResolvedValue(undefined);
    const { id: categoryId } = await h.prisma.eventCategory.findFirstOrThrow();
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

  it('is off until an admin switches it on', async () => {
    const detail = () => h.call(null, 'get', `${PUBLIC}/${event.slug}`);
    expect((await detail()).body.registration).toBeNull();
    await h
      .call(null, 'get', `${PUBLIC}/${event.slug}/registration`)
      .expect(404);
    await register(person(1)).expect(404);

    await configure({ capacity: 2 }).expect(200);
    const expected = {
      status: 'OPEN',
      openAt: null,
      closeAt: '2026-07-01T04:00:00.000Z',
      capacity: 2,
      placesLeft: 2,
      fields: [
        { key: 'name', isRequired: true },
        { key: 'email', isRequired: true },
        { key: 'studentId', isRequired: true },
        { key: 'department', isRequired: false },
      ],
    };
    expect(await state()).toEqual(expected);
    expect((await detail()).body.registration).toEqual(expected);

    await h.call(admin, 'post', `${ADMIN}/${event.id}/unpublish`).expect(200);
    await register(person(1)).expect(404);
  });

  it('stores what was asked for, confirms by email and is no participation', async () => {
    await configure().expect(200);
    await register(
      person(1, {
        email: ' Person1@Example.org ',
        batch: '54',
        phone: '01700000000',
      }),
    ).expect(204);
    expect((await list()).items).toEqual([
      {
        id: expect.any(String),
        memberId: null,
        name: 'Person 1',
        email: 'person1@example.org',
        studentId: 'ID-1',
        department: null,
        // Not asked for by this event, so not kept.
        batch: null,
        phone: null,
        registeredAt: NOW.toISOString(),
        confirmedRoles: [],
      },
    ]);
    expect(send).toHaveBeenCalledTimes(1);
    const email = send.mock.calls[0][0];
    expect(email.to).toBe('person1@example.org');
    expect(email.subject).toContain('Intro to Rust');
    expect(email.text).toContain('Room 301');
    // Anyone can type any address, so nothing they typed is sent to it.
    expect(email.text).not.toContain('Person 1');
  });

  it('refuses missing fields and unknown ones', async () => {
    await configure().expect(200);
    const missing = await register(person(1, { studentId: ' ' })).expect(400);
    expect(missing.body.details).toEqual([
      { field: 'studentId', messages: ['This is required.'] },
    ]);
    await register(person(1, { email: 'nope' })).expect(400);
    await register(person(1, { memberId: admin.memberId })).expect(400);
    expect((await list()).total).toBe(0);
  });

  it('drops scripts quietly and refuses what came too fast', async () => {
    await configure().expect(200);
    await register(person(1, { extraInfo: 'x' })).expect(204);
    await register(person(1, { elapsedMs: 10 })).expect(422);
    expect((await list()).total).toBe(0);
    expect(send).not.toHaveBeenCalled();
  });

  it('takes each address once', async () => {
    await configure().expect(200);
    await register(person(1)).expect(204);
    const again = await register(
      person(2, { email: 'PERSON1@example.org' }),
    ).expect(409);
    expect(again.body.code).toBe('EVENT_ALREADY_REGISTERED');
    // A cancelled registration frees the address.
    await h.prisma.eventRegistration.updateMany({
      data: { status: 'CANCELLED' },
    });
    await register(person(1)).expect(204);
    expect((await list()).total).toBe(1);
  });

  it('never exceeds the capacity, however many come at once (EVT-14)', async () => {
    await configure({ capacity: 5 }).expect(200);
    const answers = await Promise.all(
      Array.from({ length: 20 }, (_, n) => register(person(n))),
    );
    const statuses = answers.map(({ status }) => status);
    expect(statuses.filter((status) => status === 204)).toHaveLength(5);
    expect(statuses.filter((status) => status === 409)).toHaveLength(15);
    expect(
      new Set(
        answers
          .filter(({ status }) => status === 409)
          .map(({ body }) => body.code),
      ),
    ).toEqual(new Set(['EVENT_CAPACITY_REACHED']));
    expect(await h.prisma.eventRegistration.count()).toBe(5);
    expect(await state()).toMatchObject({ status: 'FULL', placesLeft: 0 });

    // More room opens it again; the status is never stored.
    await configure({ capacity: 6 }).expect(200);
    expect(await state()).toMatchObject({ status: 'OPEN', placesLeft: 1 });
  });

  it('opens and closes by the clock', async () => {
    await configure({
      openAt: '2026-06-20T00:00:00+06:00',
      closeAt: '2026-06-25T00:00:00+06:00',
    }).expect(200);
    const clock = jest.spyOn(h.app.get(Clock), 'now');
    const early = await register(person(1)).expect(422);
    expect(early.body.code).toBe('EVENT_REGISTRATION_NOT_OPEN');
    clock.mockReturnValue(new Date('2026-06-21T00:00:00Z'));
    await register(person(1)).expect(204);
    clock.mockReturnValue(new Date('2026-06-24T18:00:00Z'));
    expect((await state()).status).toBe('CLOSED');
    await register(person(2)).expect(422);
  });

  it('links a signed-in member and keeps the snapshot', async () => {
    await configure().expect(200);
    const member = await user('mim-member', ['MEMBER']);
    await register(person(1), member).expect(204);
    const second = await register(person(2), member).expect(409);
    expect(second.body.code).toBe('EVENT_ALREADY_REGISTERED');
    await h.prisma.member.update({
      where: { id: member.memberId },
      data: { fullName: 'New Name', department: 'EEE' },
    });
    expect((await list('?who=member')).items).toMatchObject([
      { memberId: member.memberId, name: 'Person 1', department: null },
    ]);
    expect((await list('?who=guest')).total).toBe(0);
  });

  it('refuses contradictory settings and audits a change', async () => {
    const field = async (change: object) =>
      (await configure(change).expect(400)).body.details[0].field;
    expect(await field({ closeAt: '2026-07-02T00:00:00+06:00' })).toBe(
      'closeAt',
    );
    expect(await field({ openAt: '2026-07-01T10:00:00+06:00' })).toBe('openAt');
    expect(
      await field({
        openAt: '2026-06-20T00:00:00+06:00',
        closeAt: '2026-06-20T00:00:00+06:00',
      }),
    ).toBe('openAt');
    expect(await field({ capacity: 0 })).toBe('capacity');
    await configure({ fields: [{ ...FIELDS[0], key: 'shoeSize' }] }).expect(
      400,
    );

    const { body } = await configure({
      capacity: 30,
      fields: [{ key: 'name', isEnabled: false, isRequired: false }, ...FIELDS],
    }).expect(200);
    expect(body.registration).toMatchObject({
      isEnabled: true,
      capacity: 30,
      status: 'OPEN',
      registeredCount: 0,
    });
    expect(body.registration.fields[0]).toEqual({
      key: 'name',
      isEnabled: true,
      isRequired: true,
    });
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityId: event.id, action: 'UPDATE' },
      orderBy: { createdAt: 'desc' },
    });
    expect(log.afterData).toMatchObject({
      registrationEnabled: true,
      capacity: 30,
      registrationFields: [
        'name (required)',
        'email (required)',
        'studentId (required)',
        'department',
      ],
    });
  });

  it('lists with search and sorting, and exports a safe CSV', async () => {
    await configure().expect(200);
    await register(person('B', { name: '=HYPERLINK("x")' })).expect(204);
    await register(person('A', { name: 'আয়েশা, Rahman' })).expect(204);
    expect((await list('?search=persona@')).total).toBe(1);
    expect((await list('?sort=name&pageSize=1')).items).toHaveLength(1);

    const file = await h
      .call(admin, 'get', `${ADMIN}/${event.id}/registrations/export`)
      .expect(200);
    expect(file.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(file.headers['content-disposition']).toBe(
      `attachment; filename="${event.slug}-registrations.csv"`,
    );
    const lines = file.text.split('\r\n');
    expect(lines[0]).toMatch(/^\uFEFF?"Name","Email"/);
    expect(file.text).toContain(`"'=HYPERLINK(""x"")","personb@example.org"`);
    expect(file.text).toContain('"আয়েশা, Rahman"');
    expect(file.text).toContain('"2026-06-15 12:00"');
  });

  it('lets only admins of the Events section see or change anything', async () => {
    const outsider = await user(
      'gal-gallery',
      ['MEMBER', 'DEPARTMENT_ADMIN'],
      ['GALLERY'],
    );
    const insider = await user(
      'eve-events',
      ['MEMBER', 'DEPARTMENT_ADMIN'],
      ['EVENTS'],
    );
    const member = await user('mim-member', ['MEMBER']);
    const path = `${ADMIN}/${event.id}/registrations`;
    for (const url of [path, `${path}/export`]) {
      await h.call(null, 'get', url).expect(401);
      await h.call(member, 'get', url).expect(403);
      await h.call(outsider, 'get', url).expect(403);
      await h.call(insider, 'get', url).expect(200);
    }
    await configure({}, outsider).expect(403);
    await configure({}, insider).expect(200);
  });

  it('limits how often one visitor can register', async () => {
    await configure().expect(200);
    const statuses: number[] = [];
    for (let n = 0; n < 45; n += 1) {
      statuses.push((await register(person(n))).status);
    }
    expect(statuses.at(-1)).toBe(429);
  });
});
