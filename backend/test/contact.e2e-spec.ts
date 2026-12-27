import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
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

// Contact form, its email and the dashboard inbox (plan.md Phase 13, ADR 0015).
const PUBLIC = '/api/v1/contact';
const ADMIN = '/api/v1/admin/contact-messages';
const PROXY_SECRET = 'proxy-secret-for-contact-tests-0123456789';

const MESSAGE = {
  name: 'Vera Visitor',
  email: 'vera@example.org',
  subject: 'Workshop question',
  message: '<script>alert(1)</script> When is the next workshop?',
  elapsedMs: 20_000,
};

describe('Contact', () => {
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
  /** Every visitor has an address of their own unless one is given. */
  const send = (
    body: object = {},
    ip = `203.0.113.${++visitors}`,
    secret = PROXY_SECRET,
  ) =>
    h
      .call(null, 'post', PUBLIC)
      .set('x-client-ip', ip)
      .set('x-proxy-secret', secret)
      .send({ ...MESSAGE, ...body });
  const stored = () => h.prisma.contactMessage.findMany();
  const setChapterEmail = async () => {
    const root = await user('sue-super', ['MEMBER', 'SUPER_ADMIN']);
    await h
      .call(root, 'patch', '/api/v1/admin/settings', {
        values: { 'chapter.email': 'chapter@example.org' },
      })
      .expect(200);
  };
  const emails = async () => {
    // The email follows the answer, so give it a moment.
    for (let tries = 0; tries < 40; tries++) {
      const files = await readdir(sink);
      if (files.length > 0) {
        return Promise.all(
          files.map(async (file) =>
            JSON.parse(await readFile(path.join(sink, file), 'utf8')),
          ),
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return [];
  };

  beforeAll(async () => {
    sink = await mkdtemp(path.join(tmpdir(), 'contact-sink-'));
    process.env.EMAIL_SINK_DIR = sink;
    process.env.RESEND_API_KEY = '';
    process.env.PROXY_SHARED_SECRET = PROXY_SECRET;
    h = await startAdminHarness();
  });
  beforeEach(async () => {
    await resetAdminHarness(h);
    for (const file of await readdir(sink)) await rm(path.join(sink, file));
    admin = await user('erin-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);
  });
  afterAll(async () => {
    await stopAdminHarness(h);
    await rm(sink, { recursive: true, force: true });
    delete process.env.EMAIL_SINK_DIR;
    delete process.env.RESEND_API_KEY;
    delete process.env.PROXY_SHARED_SECRET;
  });

  describe('POST /contact', () => {
    it('stores the message and emails the chapter, answerable to the visitor', async () => {
      await setChapterEmail();
      const response = await send({ name: '  Vera   Visitor ' }).expect(204);
      expect(response.text).toBe('');
      expect(await stored()).toEqual([
        expect.objectContaining({
          name: 'Vera Visitor',
          email: MESSAGE.email,
          subject: MESSAGE.subject,
          message: MESSAGE.message,
          status: 'NEW',
          handledBy: null,
        }),
      ]);
      const [email] = await emails();
      expect(email).toMatchObject({
        to: 'chapter@example.org',
        replyTo: MESSAGE.email,
        subject: 'Website message: Workshop question',
      });
      expect(email.html).not.toContain('<script>');
      expect(email.text).toContain('When is the next workshop?');
    });

    it('still accepts the message when no chapter email is set', async () => {
      await send().expect(204);
      expect(await stored()).toHaveLength(1);
    });

    it('drops a message with the hidden field filled, with the same answer', async () => {
      const response = await send({ extraInfo: 'buy now' }).expect(204);
      expect(response.text).toBe('');
      expect(await stored()).toEqual([]);
    });

    it('refuses a message sent faster than a person can write', async () => {
      const response = await send({ elapsedMs: 500 }).expect(422);
      expect(response.body.code).toBe('SUBMITTED_TOO_FAST');
      expect(await stored()).toEqual([]);
    });

    it.each([
      ['name', { name: ' A ' }],
      ['email', { email: 'nobody' }],
      ['subject', { subject: '' }],
      ['message', { message: 'short' }],
      ['message', { message: 'x'.repeat(5001) }],
      ['elapsedMs', { elapsedMs: null }],
      ['status', { status: 'RESOLVED' }],
    ])('rejects a bad %s', async (field, body) => {
      const response = await send(body).expect(400);
      expect(
        response.body.details.map((d: { field: string }) => d.field),
      ).toEqual([field]);
    });

    it('stops the sixth message from one address without blocking others', async () => {
      const ip = '198.51.100.1';
      for (let i = 0; i < 5; i++) await send({}, ip).expect(204);
      const refused = await send({}, ip).expect(429);
      expect(refused.body.code).toBe('RATE_LIMITED');
      await send({}, '198.51.100.2').expect(204);
    });

    it('does not let a made-up address escape the limit', async () => {
      const answers = [];
      for (let i = 0; i < 6; i++) {
        answers.push((await send({}, `192.0.2.${i}`, 'guess')).status);
      }
      expect(answers.at(-1)).toBe(429);
    });
  });

  describe('admin inbox', () => {
    const add = async (data: object = {}) =>
      h.prisma.contactMessage.create({
        data: {
          name: MESSAGE.name,
          email: MESSAGE.email,
          subject: MESSAGE.subject,
          message: MESSAGE.message,
          ...data,
        },
      });

    it('requires contact.manage', async () => {
      await h.call(null, 'get', ADMIN).expect(401);
      const dan = await user(
        'dan-department',
        ['MEMBER', 'DEPARTMENT_ADMIN'],
        ['SPONSORS'],
      );
      const { id } = await add();
      for (const [method, url] of [
        ['get', ADMIN],
        ['patch', `${ADMIN}/${id}`],
      ] as const) {
        const response = await h
          .call(dan, method, url, method === 'patch' ? { status: 'READ' } : {})
          .expect(403);
        expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
      }
    });

    it('lists newest first without spam, and filters, searches and pages', async () => {
      await add({ subject: 'Old one', createdAt: new Date('2026-01-01') });
      await add({ subject: 'New one', createdAt: new Date('2026-02-01') });
      await add({ subject: 'Junk', status: 'SPAM', handledAt: new Date() });
      const subjects = async (query = '') => {
        const { body } = await h
          .call(admin, 'get', `${ADMIN}${query}`)
          .expect(200);
        return body.items.map((m: { subject: string }) => m.subject);
      };
      expect(await subjects()).toEqual(['New one', 'Old one']);
      expect(await subjects('?status=SPAM')).toEqual(['Junk']);
      expect(await subjects('?search=OLD')).toEqual(['Old one']);
      expect(await subjects('?pageSize=1&page=2')).toEqual(['Old one']);
      await h.call(admin, 'get', `${ADMIN}?status=LOST`).expect(400);
    });

    it('records who handled a message, clears it for NEW, and audits only the status', async () => {
      const { id } = await add();
      const done = await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { status: 'RESOLVED' })
        .expect(200);
      expect(done.body).toMatchObject({
        status: 'RESOLVED',
        handledBy: 'erin-exec',
        handledAt: expect.any(String),
      });
      // The same status again changes nothing and writes no audit row.
      await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { status: 'RESOLVED' })
        .expect(200);
      const again = await h
        .call(admin, 'patch', `${ADMIN}/${id}`, { status: 'NEW' })
        .expect(200);
      expect(again.body).toMatchObject({ handledBy: null, handledAt: null });

      const rows = await h.prisma.auditLog.findMany({
        orderBy: { createdAt: 'asc' },
      });
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        action: 'STATUS_CHANGE',
        entityType: 'contact_message',
        entityId: id,
        beforeData: { status: 'NEW' },
        afterData: { status: 'RESOLVED' },
      });
    });

    it('answers 404 for an unknown message and 400 for a malformed id', async () => {
      const unknown = '00000000-0000-4000-8000-000000000000';
      await h
        .call(admin, 'patch', `${ADMIN}/${unknown}`, { status: 'READ' })
        .expect(404);
      await h
        .call(admin, 'patch', `${ADMIN}/x`, { status: 'READ' })
        .expect(400);
    });
  });
});
