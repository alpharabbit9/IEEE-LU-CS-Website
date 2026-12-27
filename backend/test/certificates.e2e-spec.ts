import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import request from 'supertest';
import jsQR from 'jsqr';
import sharp from 'sharp';
import {
  seedAchievementCategories,
  seedEventCategories,
  seedParticipationRoles,
} from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

const ADMIN = '/api/v1/admin/certificates';
const MINE = '/api/v1/me/certificates';
const VERIFY = '/api/v1/certificates';
const PUBLIC_KEYS = [
  'event',
  'issueDate',
  'issuedBy',
  'recipient',
  'revokedOn',
  'status',
  'title',
  'type',
];

/** Phase 30 (plan.md): issue, revoke and verify certificates (ADR 0030). */
describe('certificates', () => {
  let h: AdminHarness;
  let admin: TestUser;
  let scoped: TestUser;
  let ada: TestUser;
  let omar: TestUser;
  let eventId: string;
  let otherEventId: string;

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedParticipationRoles(h.prisma);
    await seedEventCategories(h.prisma);
    await seedAchievementCategories(h.prisma);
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
    admin = await user('Rima Reviewer', ['EXECUTIVE_ADMIN']);
    scoped = await user('Sami Scoped', ['DEPARTMENT_ADMIN'], ['EVENTS']);
    ada = await user('Ada Author');
    omar = await user('Omar Other');
    for (const one of [admin, scoped, ada, omar]) await h.signIn(one);
    eventId = await event('Code Night');
    otherEventId = await event('Other Night');
  });

  const event = async (title: string) => {
    const category = await h.prisma.eventCategory.findFirstOrThrow();
    const { id } = await h.prisma.event.create({
      data: {
        title,
        slug: title.toLowerCase().replaceAll(' ', '-'),
        categoryId: category.id,
        startAt: new Date('2026-03-01T04:00:00Z'),
        endAt: new Date('2026-03-01T08:00:00Z'),
        publishedAt: new Date(),
        createdBy: admin.userId,
        updatedBy: admin.userId,
      },
    });
    return id;
  };
  const took = async (
    memberId: string | null,
    role = 'PARTICIPANT',
    at = eventId,
  ) => {
    const { id: roleId } =
      await h.prisma.eventParticipationRole.findUniqueOrThrow({
        where: { code: role },
      });
    const { id } = await h.prisma.eventParticipation.create({
      data: {
        eventId: at,
        memberId,
        externalName: memberId ? null : 'Guest',
        roleId,
        confirmedBy: admin.userId,
        confirmedAt: new Date(),
      },
    });
    return id;
  };
  const achieved = async (status = 'APPROVED') => {
    const category = await h.prisma.achievementCategory.findFirstOrThrow();
    const { id } = await h.prisma.achievement.create({
      data: {
        memberId: ada.memberId,
        title: 'First place at BuildFest',
        categoryId: category.id,
        achievementDate: new Date('2026-02-01'),
        status,
      },
    });
    return id;
  };
  const issue = (body: object, user = admin) =>
    h.call(user, 'post', ADMIN, body);
  const issued = async (body: object) =>
    (await issue(body).expect(201)).body as {
      id: string;
      verificationCode: string;
      verifyUrl: string;
      qrCode: string;
    };
  const bulk = (body: object, user = admin) =>
    h.call(user, 'post', `${ADMIN}/bulk`, body);
  const revoke = (id: string, reason?: string) =>
    h.call(admin, 'post', `${ADMIN}/${id}/revoke`, { reason });
  const verify = (code: string) =>
    request(h.app.getHttpServer()).get(`${VERIFY}/${code}`);

  it('issues for a participation or an achievement, with the type that follows from it', async () => {
    const speaking = await issued({
      participationId: await took(ada.memberId, 'SPEAKER'),
    });
    expect(speaking).toMatchObject({
      recipient: 'Ada Author',
      type: 'SPEAKER',
      title: 'Certificate for Speaking',
      event: 'Code Night',
      issuedBy: 'Rima Reviewer',
      isRevoked: false,
    });
    expect(speaking.verificationCode).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    expect(speaking.verifyUrl).toMatch(
      new RegExp(`^http.*/verify/${speaking.verificationCode}$`),
    );
    expect(
      await issued({
        achievementId: await achieved(),
        title: 'Well done',
        issueDate: '2026-02-03',
      }),
    ).toMatchObject({
      type: 'ACHIEVEMENT',
      title: 'Well done',
      event: 'First place at BuildFest',
      issueDate: '2026-02-03',
    });
    // Mentors and judges are thanked (ADR 0030 §3).
    expect(
      await issued({ participationId: await took(omar.memberId, 'JUDGE') }),
    ).toMatchObject({ type: 'APPRECIATION' });

    expect(
      await h.prisma.auditLog.count({
        where: { action: 'ISSUE', entityType: 'certificate' },
      }),
    ).toBe(3);
    expect(
      await h.prisma.notification.count({ where: { userId: ada.userId } }),
    ).toBe(2);
  });

  it('refuses what is not on record, and anything but one source', async () => {
    const participationId = await took(ada.memberId);
    const achievementId = await achieved();
    await issue({}).expect(400);
    await issue({ participationId, achievementId }).expect(400);
    await issue({ participationId, type: 'SPEAKER' }).expect(400);
    await issue({ participationId, issueDate: '2099-01-01' }).expect(400);
    await issue({ participationId, issueDate: '2026-02-30' }).expect(400);
    await issue({ participationId: achievementId }).expect(404);
    await issue({ participationId: await took(null) }).expect(404);
    await issue({ achievementId: await achieved('SUBMITTED') }).expect(404);
    await h.prisma.eventParticipation.update({
      where: { id: participationId },
      data: { deletedAt: new Date() },
    });
    await issue({ participationId }).expect(404);
    expect(await h.prisma.certificate.count()).toBe(0);
  });

  it('gives one valid certificate per source, also when two admins press at once', async () => {
    const participationId = await took(ada.memberId);
    const answers = await Promise.all(
      [1, 2, 3].map(() => issue({ participationId })),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409]);
    expect(answers.find(({ status }) => status === 409)!.body).toMatchObject({
      code: 'CERTIFICATE_ALREADY_ISSUED',
    });
    // A revoked one makes room for a corrected one.
    const { id } = answers.find(({ status }) => status === 201)!.body as {
      id: string;
    };
    await revoke(id, 'Wrong name').expect(200);
    await issue({ participationId }).expect(201);
  });

  it('issues to many at once, skips who has one, and is all or nothing', async () => {
    const first = await took(ada.memberId);
    const second = await took(omar.memberId, 'VOLUNTEER');
    await issued({ participationId: first });
    const body = { eventId, participationIds: [first, second] };
    expect((await bulk(body).expect(200)).body).toEqual({
      issued: 1,
      skipped: ['Ada Author'],
    });
    expect((await bulk(body).expect(200)).body).toEqual({
      issued: 0,
      skipped: ['Ada Author', 'Omar Other'],
    });
    expect(
      await h.prisma.certificate.findFirst({
        where: { participationId: second },
      }),
    ).toMatchObject({ certificateType: 'VOLUNTEER', eventId });

    // One wrong entry, and nobody gets anything.
    const third = await took(omar.memberId, 'SPEAKER');
    const elsewhere = await took(omar.memberId, 'SPEAKER', otherEventId);
    await bulk({ eventId, participationIds: [third, elsewhere] }).expect(400);
    await bulk({ eventId, participationIds: [] }).expect(400);
    expect(await h.prisma.certificate.count()).toBe(2);
  });

  it('shows who can get one and who already did', async () => {
    const first = await took(ada.memberId);
    await took(omar.memberId, 'VOLUNTEER');
    await took(null);
    await issued({ participationId: first });
    const { body } = await h.call(
      admin,
      'get',
      `${ADMIN}/events/${eventId}/people`,
    );
    expect(body).toMatchObject({
      externalCount: 1,
      people: [
        { name: 'Ada Author', type: 'PARTICIPATION', hasCertificate: true },
        { name: 'Omar Other', type: 'VOLUNTEER', hasCertificate: false },
      ],
    });
    expect((await h.call(admin, 'get', `${ADMIN}/events`)).body).toEqual([
      { id: eventId, title: 'Code Night' },
    ]);
    await achieved();
    expect(
      (await h.call(admin, 'get', `${ADMIN}/achievements?search=ada`)).body,
    ).toMatchObject([{ memberName: 'Ada Author', hasCertificate: false }]);
  });

  it('answers valid, revoked and invalid in one shape with the allowed fields only', async () => {
    const { id, verificationCode: code } = await issued({
      participationId: await took(ada.memberId),
    });
    const valid = await verify(code).expect(200);
    expect(Object.keys(valid.body as object).sort()).toEqual(PUBLIC_KEYS);
    expect(valid.body).toMatchObject({
      status: 'VALID',
      recipient: 'Ada Author',
      event: 'Code Night',
      revokedOn: null,
    });
    expect(valid.headers['cache-control']).toBe('no-store');
    // Typed from paper.
    const typed = `${code.slice(0, 13).toLowerCase()}-${code.slice(13)}`;
    expect((await verify(typed)).body).toEqual(valid.body);

    await revoke(id, 'Issued to the wrong person').expect(200);
    const revoked = await verify(code).expect(200);
    expect(Object.keys(revoked.body as object).sort()).toEqual(PUBLIC_KEYS);
    expect(revoked.body).toMatchObject({
      status: 'REVOKED',
      revokedOn: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    for (const secret of [id, ada.memberId, 'wrong person', 'example.org']) {
      expect(revoked.text).not.toContain(secret);
    }

    const unknown = await verify('0'.repeat(26)).expect(200);
    expect(Object.keys(unknown.body as object).sort()).toEqual(PUBLIC_KEYS);
    expect(unknown.body).toMatchObject({ status: 'INVALID', recipient: null });
    expect((await verify('nonsense').expect(200)).body).toEqual(unknown.body);
  });

  it('revokes once, with a reason, and keeps the record', async () => {
    const { id } = await issued({ participationId: await took(ada.memberId) });
    await revoke(id).expect(400);
    await revoke(id, '  ').expect(400);
    expect((await revoke(id, 'Wrong name').expect(200)).body).toMatchObject({
      isRevoked: true,
      revokedBy: 'Rima Reviewer',
      revocationReason: 'Wrong name',
    });
    expect((await revoke(id, 'Again').expect(422)).body).toMatchObject({
      code: 'CERTIFICATE_ALREADY_REVOKED',
    });
    await revoke(ada.memberId, 'Nothing there').expect(404);
    expect(
      await h.prisma.auditLog.findFirst({ where: { action: 'REVOKE' } }),
    ).toMatchObject({ entityId: id });
    await h.call(admin, 'get', `${ADMIN}/${id}/pdf`).expect(422);
    await h.call(ada, 'get', `${MINE}/${id}/pdf`).expect(422);
    expect((await h.call(ada, 'get', MINE)).body).toMatchObject([
      { id, revokedAt: expect.any(String) },
    ]);
  });

  it('is for Executive Admins and above, and members see only their own', async () => {
    const participationId = await took(ada.memberId);
    const { id } = await issued({ participationId });
    for (const user of [scoped, ada]) {
      await issue({ participationId }, user).expect(403);
      await bulk({ eventId, participationIds: [participationId] }, user).expect(
        403,
      );
      await h.call(user, 'get', ADMIN).expect(403);
      await h.call(user, 'get', `${ADMIN}/${id}`).expect(403);
      await h
        .call(user, 'post', `${ADMIN}/${id}/revoke`, { reason: 'Because' })
        .expect(403);
    }
    await request(h.app.getHttpServer()).get(ADMIN).expect(401);
    await request(h.app.getHttpServer()).get(MINE).expect(401);
    expect((await h.call(omar, 'get', MINE)).body).toEqual([]);
    await h.call(omar, 'get', `${MINE}/${id}/pdf`).expect(404);
  });

  it('draws the document and a QR code that leads to its page', async () => {
    const { id, qrCode, verifyUrl } = await issued({
      participationId: await took(ada.memberId),
    });
    const pdf = await h
      .call(ada, 'get', `${MINE}/${id}/pdf`)
      .buffer()
      .parse((response, done) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect(pdf.headers['content-disposition']).toMatch(
      /^attachment; filename="certificate-[0-9A-Z]{8}\.pdf"$/,
    );
    const file = pdf.body as Buffer;
    expect(file.subarray(0, 5).toString()).toBe('%PDF-');
    expect(file.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(1);

    const { data, info } = await sharp(
      Buffer.from(qrCode.split(',')[1], 'base64'),
    )
      .resize(400)
      .flatten({ background: '#fff' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(
      jsQR.default(new Uint8ClampedArray(data), info.width, info.height)?.data,
    ).toBe(verifyUrl);
  });

  it('puts valid ones on the public profile and the journey, never revoked ones', async () => {
    const { id } = await issued({ participationId: await took(ada.memberId) });
    const profile = async () =>
      (
        await request(h.app.getHttpServer())
          .get('/api/v1/members/ada-author')
          .expect(200)
      ).body as { certificates: object[]; journey: { kind: string }[] };
    const before = await profile();
    expect(before.certificates).toHaveLength(1);
    expect(Object.keys(before.certificates[0]).sort()).toEqual([
      'event',
      'issueDate',
      'title',
      'type',
      'verificationCode',
    ]);
    expect(before.journey.map(({ kind }) => kind)).toContain('CERTIFICATE');
    await revoke(id, 'Wrong name').expect(200);
    const after = await profile();
    expect(after.certificates).toEqual([]);
    expect(after.journey.map(({ kind }) => kind)).not.toContain('CERTIFICATE');
  });

  it('finds and filters', async () => {
    const { id } = await issued({ participationId: await took(ada.memberId) });
    await issued({ participationId: await took(omar.memberId, 'SPEAKER') });
    await issued({ achievementId: await achieved() });
    await revoke(id, 'Wrong name').expect(200);
    const total = async (query: string) =>
      (
        (await h.call(admin, 'get', `${ADMIN}?${query}`).expect(200)).body as {
          total: number;
        }
      ).total;
    expect(await total('')).toBe(3);
    expect(await total('search=omar')).toBe(1);
    expect(await total('search=buildfest')).toBe(1);
    expect(await total('status=REVOKED')).toBe(1);
    expect(await total('status=VALID')).toBe(2);
    expect(await total('type=SPEAKER')).toBe(1);
    expect(await total(`eventId=${eventId}`)).toBe(2);
    await h.call(admin, 'get', `${ADMIN}?type=NONSENSE`).expect(400);
  });

  it('holds its rules in the database too', async () => {
    const participationId = await took(ada.memberId);
    const row = {
      memberId: ada.memberId,
      title: 'X',
      certificateType: 'PARTICIPATION',
      issueDate: new Date('2026-03-01'),
      issuedBy: admin.userId,
      verificationCode: 'X',
    };
    const create = (data: object) =>
      h.prisma.certificate.create({ data: { ...row, ...data } });
    await expect(create({})).rejects.toThrow();
    await expect(create({ participationId })).rejects.toThrow();
    await expect(
      create({ participationId, eventId, achievementId: await achieved() }),
    ).rejects.toThrow();
    await expect(
      create({ participationId, eventId, certificateType: 'OTHER' }),
    ).rejects.toThrow();
    await create({ participationId, eventId });
    await expect(
      h.prisma.eventParticipation.delete({ where: { id: participationId } }),
    ).rejects.toThrow();
  });

  it('stops guessing (CER-10)', async () => {
    const answers: number[] = [];
    for (let i = 0; i < 31; i += 1) {
      answers.push((await verify('0'.repeat(26))).status);
    }
    expect(answers.at(-1)).toBe(429);
  });
});
