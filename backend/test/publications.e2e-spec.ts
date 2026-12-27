import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import request from 'supertest';
import { seedPublicationTypes } from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

const MINE = '/api/v1/me/publications';
const MY_LIST = '/api/v1/me/submissions';
const QUEUE = '/api/v1/admin/submissions';
const ADMIN = '/api/v1/admin/publications';
const PUBLIC = '/api/v1/publications';

interface Card {
  slug: string;
  title: string;
}

/** Phase 36 (plan.md): a citable archive of publications (ADR 0034). */
describe('publications', () => {
  let h: AdminHarness;
  let author: TestUser;
  let other: TestUser;
  let reviewer: TestUser;
  let scoped: TestUser;
  let outside: TestUser;
  let types: Map<string, string>;

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedPublicationTypes(h.prisma);
    types = new Map(
      (await h.prisma.publicationType.findMany()).map(({ code, id }) => [
        code,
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
    scoped = await user('Sami Scoped', ['DEPARTMENT_ADMIN'], ['PUBLICATIONS']);
    outside = await user('Oli Outside', ['DEPARTMENT_ADMIN'], ['ACHIEVEMENTS']);
    for (const one of [author, other, reviewer, scoped, outside]) {
      await h.signIn(one);
    }
  });

  const input = (over: object = {}) => ({
    title: 'Sorting faster on small machines',
    abstract: 'We sort numbers on machines with very little memory.',
    typeId: types.get('JOURNAL'),
    venue: 'IEEE Trans. Comput.',
    publicationDate: '2025-06-15',
    doi: 'https://doi.org/10.1109/5.771073',
    xploreUrl: 'https://ieeexplore.ieee.org/document/771073',
    authors: [
      { externalName: 'Eve Mary External' },
      { memberId: author.memberId },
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
  const attach = (id: string, user = author, bytes = '%PDF-1.7\n%%EOF') =>
    h
      .call(user, 'post', `${MINE}/${id}/pdf`)
      .attach('file', Buffer.from(bytes), 'paper.pdf');
  const confirm = (id: string, confirmed: boolean, user = reviewer) =>
    h.call(user, 'put', `${ADMIN}/${id}/pdf-confirmation`, { confirmed });

  it('shows an approved publication with its authors in order and its citation', async () => {
    const { slug, id } = await publish();
    const { body, text } = await read(PUBLIC).expect(200);
    expect(body).toEqual({
      items: [
        {
          slug,
          title: 'Sorting faster on small machines',
          abstract: 'We sort numbers on machines with very little memory.',
          type: { code: 'JOURNAL', name: 'Journal article' },
          venue: 'IEEE Trans. Comput.',
          publicationDate: '2025-06-15',
          doi: '10.1109/5.771073',
          xploreUrl: 'https://ieeexplore.ieee.org/document/771073',
          hasPdf: false,
          authors: [
            { slug: null, fullName: 'Eve Mary External', photoUrl: null },
            { slug: 'ada-author', fullName: 'Ada Author', photoUrl: null },
          ],
          citation:
            'E. M. External and A. Author, “Sorting faster on small machines,” IEEE Trans. Comput., Jun. 2025, doi: 10.1109/5.771073.',
        },
      ],
      nextCursor: null,
      total: 1,
    });
    expect(text).not.toContain(id);
    expect(text).not.toContain(author.memberId);
  });

  it('keeps the PDF from everybody until an admin allows it (PUB-04)', async () => {
    const { id, slug, submissionId } = await draft();
    await attach(id, author, '<html>').expect(400);
    await attach(id, other).expect(404);
    const mine = await attach(id).expect(200);
    expect(mine.body).toMatchObject({
      hasPdf: true,
      pdfRedistributionConfirmed: false,
    });
    const [file] = h.supabase.storedObjects();
    expect(file.key).toMatch(/^private-files\/publications\//);
    // Neither the form nor the author can say yes.
    await h
      .call(
        author,
        'put',
        `${MINE}/${id}`,
        input({ pdfRedistributionConfirmed: true }),
      )
      .expect(400);
    await submit(submissionId).expect(204);
    await confirm(id, true, author).expect(403);
    await confirm(id, true, outside).expect(403);
    await decide(submissionId, 'start-review').expect(200);
    await decide(submissionId, 'approve').expect(200);

    const pdf = () => read(`${PUBLIC}/${slug}/pdf`);
    const listed = async () => (await read(PUBLIC).expect(200)).body.items[0];
    expect((await listed()).hasPdf).toBe(false);
    await pdf().expect(404);
    expect(
      (await h.call(scoped, 'get', `${ADMIN}/${id}/pdf`).expect(200)).body.url,
    ).toContain('token=');

    await confirm(id, true, scoped).expect(200);
    expect((await listed()).hasPdf).toBe(true);
    expect((await pdf().expect(200)).body.url).toContain('token=');
    expect(JSON.stringify(await listed())).not.toContain('publications/');
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityType: 'publication', entityId: id, action: 'UPDATE' },
    });
    expect(log.beforeData).toEqual({ pdfRedistributionConfirmed: false });

    await confirm(id, false).expect(200);
    await pdf().expect(404);
    await confirm(id, true).expect(200);
    await decide(submissionId, 'archive').expect(200);
    await pdf().expect(404);
  });

  it('asks for permission again for another file', async () => {
    const { id, submissionId } = await draft();
    await confirm(id, true).expect(404);
    await attach(id).expect(200);
    await submit(submissionId).expect(204);
    await confirm(id, true).expect(200);
    await decide(submissionId, 'start-review').expect(200);
    await h
      .call(reviewer, 'post', `${QUEUE}/${submissionId}/return`, {
        feedback: 'The final version, please.',
      })
      .expect(200);
    expect((await attach(id).expect(200)).body).toMatchObject({
      pdfRedistributionConfirmed: false,
    });
    expect(h.supabase.storedObjects()).toHaveLength(1);
    await h.call(author, 'delete', `${MINE}/${id}/pdf`).expect(200);
    expect(h.supabase.storedObjects()).toHaveLength(0);
    await submit(submissionId).expect(204);
    await confirm(id, true).expect(400);
  });

  it('filters by year, type and author, latest first', async () => {
    await publish({ title: 'Older one', publicationDate: '2023-01-01' });
    await publish({
      title: 'A thesis',
      typeId: types.get('THESIS'),
      publicationDate: '2024-05-05',
      authors: [{ memberId: other.memberId }],
    });
    await publish({ title: 'Newest one' });
    expect(await titles()).toEqual(['Newest one', 'A thesis', 'Older one']);
    expect(await titles('?year=2023')).toEqual(['Older one']);
    expect(await titles('?type=THESIS')).toEqual(['A thesis']);
    expect(await titles('?author=omar-other')).toEqual(['A thesis']);
    const first = (await read(`${PUBLIC}?limit=2`).expect(200)).body;
    expect(await titles(`?limit=2&cursor=${first.nextCursor}`)).toEqual([
      'Older one',
    ]);
    expect(
      (await read('/api/v1/members/ada-author/publications')).body.total,
    ).toBe(2);
    expect((await read(`${PUBLIC}/filters`)).body).toEqual({
      years: [2025, 2024, 2023],
      types: [
        { code: 'JOURNAL', name: 'Journal article' },
        { code: 'THESIS', name: 'Thesis' },
      ],
      authors: [
        { slug: 'ada-author', name: 'Ada Author' },
        { slug: 'omar-other', name: 'Omar Other' },
      ],
    });
  });

  it('is corrected by its reviewer, order of authors included', async () => {
    const { id, submissionId } = await draft();
    await h.call(reviewer, 'get', `${ADMIN}/${id}`).expect(404);
    await submit(submissionId).expect(204);
    const { body } = await h
      .call(
        reviewer,
        'put',
        `${ADMIN}/${id}`,
        input({
          authors: [
            { memberId: author.memberId },
            { externalName: 'Eve Mary External' },
          ],
        }),
      )
      .expect(200);
    expect(body.citation).toMatch(/^A\. Author and E\. M\. External, /);
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityType: 'publication', entityId: id, action: 'UPDATE' },
    });
    expect(log.beforeData).toEqual({
      authors: 'Eve Mary External, Ada Author',
    });
  });

  it('checks the form', async () => {
    const cases: [object, string][] = [
      [{ authors: [] }, 'authors'],
      [{ authors: [{}] }, 'authors'],
      [{ doi: 'not a doi' }, 'doi'],
      [{ xploreUrl: 'https://example.org/771073' }, 'xploreUrl'],
      [{ typeId: author.memberId }, 'typeId'],
      [{ publicationDate: '2999-01-01' }, 'publicationDate'],
      [{ abstract: 'Short' }, 'abstract'],
      [{ pdfUrl: 'x' }, 'pdfUrl'],
    ];
    for (const [over, field] of cases) {
      const { body } = await h
        .call(author, 'post', MINE, input(over))
        .expect(400);
      expect(body.details.map((one: { field: string }) => one.field)).toContain(
        field,
      );
    }
    expect(await h.prisma.publication.count()).toBe(0);
  });
});
