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
import { seedPostTypes } from '../prisma/seed.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

const MINE = '/api/v1/me/posts';
const MY_LIST = '/api/v1/me/submissions';
const QUEUE = '/api/v1/admin/submissions';
const ADMIN = '/api/v1/admin/posts';
const PUBLIC = '/api/v1/posts';

interface Card {
  slug: string;
  title: string;
}

/** Phase 33 (plan.md): member posts through the shared review (ADR 0032). */
describe('posts', () => {
  let h: AdminHarness;
  let author: TestUser;
  let other: TestUser;
  let reviewer: TestUser;
  let scoped: TestUser;
  let outside: TestUser;
  let types: Map<string, string>;

  beforeAll(async () => {
    h = await startAdminHarness();
    await seedPostTypes(h.prisma);
    types = new Map(
      (await h.prisma.postType.findMany()).map(({ code, id }) => [code, id]),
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
    scoped = await user('Sami Scoped', ['DEPARTMENT_ADMIN'], ['POSTS']);
    outside = await user('Oli Outside', ['DEPARTMENT_ADMIN'], ['ACHIEVEMENTS']);
    for (const one of [author, other, reviewer, scoped, outside]) {
      await h.signIn(one);
    }
  });

  const input = (over: object = {}) => ({
    title: 'How we built our robot',
    typeId: types.get('TECHNICAL_ARTICLE'),
    body: '<p>It started with a motor.</p>',
    tags: ['Robotics', 'C++'],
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

  it('is public only once approved, and never again after it is archived', async () => {
    const { slug, submissionId } = await draft();
    const isGone = () => read(`${PUBLIC}/${slug}`).expect(404);
    await isGone();
    await submit(submissionId).expect(204);
    await isGone();
    await decide(submissionId, 'start-review').expect(200);
    await isGone();
    expect(await titles()).toEqual([]);
    await decide(submissionId, 'approve').expect(200);

    const { body } = await read(`${PUBLIC}/${slug}`).expect(200);
    expect(body).toEqual({
      slug: 'how-we-built-our-robot',
      title: 'How we built our robot',
      excerpt: 'It started with a motor.',
      coverUrl: null,
      readingTimeMinutes: 1,
      publishedAt: expect.any(String),
      type: { code: 'TECHNICAL_ARTICLE', name: 'Technical article' },
      tags: [
        { slug: 'c-plus-plus', name: 'C++' },
        { slug: 'robotics', name: 'Robotics' },
      ],
      author: { slug: 'ada-author', fullName: 'Ada Author', photoUrl: null },
      body: '<p>It started with a motor.</p>',
      related: [],
    });
    await decide(submissionId, 'archive').expect(200);
    await isGone();
    expect(await titles()).toEqual([]);
  });

  it('stores nothing that could run, and cleans again when reading', async () => {
    const { id, slug } = await publish({
      body: '<p onclick="alert(1)">Hi</p><script>alert(1)</script><pre><code>&lt;script&gt;alert(1)&lt;/script&gt;</code></pre><img src="https://evil.example/pixel.gif">',
    });
    const safe =
      '<p>Hi</p><pre><code>&lt;script&gt;alert(1)&lt;/script&gt;</code></pre>';
    expect(
      (await h.prisma.post.findUniqueOrThrow({ where: { id } })).body,
    ).toBe(safe);
    await h.prisma.post.update({
      where: { id },
      data: { body: `${safe}<img src=x onerror=alert(1)>` },
    });
    expect((await read(`${PUBLIC}/${slug}`)).body.body).toBe(safe);
  });

  it('takes pictures for the text and a cover, and only while the author may edit', async () => {
    const image = await h
      .call(author, 'post', `${MINE}/images`)
      .attach('file', await png(), 'x.png')
      .expect(200);
    const { url } = image.body as { url: string };
    const { id, submissionId } = await draft({
      body: `<img src="${url}" alt="The robot">`,
    });
    const mine = await h.call(author, 'get', `${MINE}/${id}`).expect(200);
    expect(mine.body.body).toBe(`<img src="${url}" alt="The robot" />`);

    const cover = (user = author) =>
      h
        .call(user, 'post', `${MINE}/${id}/cover`)
        .attach('file', Buffer.from('<svg/>'), 'x.png');
    await cover().expect(400);
    await cover(other).expect(404);
    const setCover = async () =>
      h
        .call(author, 'post', `${MINE}/${id}/cover`)
        .attach('file', await png(), 'x.png');
    expect((await setCover()).body.coverUrl).toContain('/public-assets/posts/');
    // A second cover replaces the first; the picture in the text stays.
    expect((await setCover()).status).toBe(200);
    expect(h.supabase.storedObjects()).toHaveLength(2);

    await submit(submissionId).expect(204);
    expect((await setCover()).status).toBe(422);
    expect(h.supabase.storedObjects()).toHaveLength(2);
    await h
      .call(null, 'post', `${MINE}/images`)
      .attach('file', await png(), 'x.png')
      .expect(401);
  });

  it('may be saved half-written, but not submitted empty', async () => {
    const { id, submissionId } = await draft({ body: '<p></p>', tags: [] });
    const refused = await submit(submissionId).expect(400);
    expect(refused.body.details[0].field).toBe('body');
    expect(
      await h.prisma.submission.findUnique({ where: { id: submissionId } }),
    ).toMatchObject({ status: 'DRAFT' });
    await h.call(author, 'put', `${MINE}/${id}`, input()).expect(200);
    await submit(submissionId).expect(204);
  });

  it('moves the address with the title of a draft, and never after publishing', async () => {
    const first = await draft();
    const second = await draft();
    expect([first.slug, second.slug]).toEqual([
      'how-we-built-our-robot',
      'how-we-built-our-robot-2',
    ]);
    const renamed = await h
      .call(
        author,
        'put',
        `${MINE}/${second.id}`,
        input({ title: 'Line following' }),
      )
      .expect(200);
    expect(renamed.body.slug).toBe('line-following');

    const { id, slug } = await publish({ title: 'Published title' });
    const edited = await h
      .call(reviewer, 'put', `${ADMIN}/${id}`, input({ title: 'Better title' }))
      .expect(200);
    expect(edited.body).toMatchObject({ title: 'Better title', slug });
    await read(`${PUBLIC}/${slug}`).expect(200);
    const log = await h.prisma.auditLog.findFirstOrThrow({
      where: { entityType: 'post', entityId: id, action: 'UPDATE' },
    });
    expect(log.beforeData).toMatchObject({ title: 'Published title' });
    expect(log.afterData).toMatchObject({ title: 'Better title' });
    expect(Object.keys(log.afterData as object)).not.toContain('type');
  });

  it('sees one tag in every spelling', async () => {
    const { id } = await draft({
      tags: ['Machine Learning', '#machine  learning', 'AI'],
    });
    await draft({ tags: ['MACHINE LEARNING'] });
    expect(
      (await h.prisma.tag.findMany({ orderBy: { slug: 'asc' } })).map(
        ({ slug, name }) => [slug, name],
      ),
    ).toEqual([
      ['ai', 'AI'],
      ['machine-learning', 'Machine Learning'],
    ]);
    await h.call(author, 'put', `${MINE}/${id}`, input({ tags: ['AI'] }));
    expect((await h.call(author, 'get', `${MINE}/${id}`)).body.tags).toEqual([
      'AI',
    ]);
  });

  it('filters by type, tag and author, page by page', async () => {
    await publish({ title: 'One', tags: ['AI'] });
    await publish({
      title: 'Two',
      tags: ['AI', 'Web'],
      typeId: types.get('OPINION'),
    });
    await publish({ title: 'Three', tags: [] }, other);
    await draft({ title: 'Hidden', tags: ['Secret'] });

    expect(await titles()).toEqual(['Three', 'Two', 'One']);
    expect(await titles('?tag=ai')).toEqual(['Two', 'One']);
    expect(await titles('?type=OPINION')).toEqual(['Two']);
    expect(await titles('?author=omar-other')).toEqual(['Three']);
    expect(await titles('?author=nobody')).toEqual([]);
    const ofAda = await read('/api/v1/members/ada-author/posts').expect(200);
    expect(ofAda.body.total).toBe(2);

    const first = (await read(`${PUBLIC}?limit=2`).expect(200)).body;
    expect(first.total).toBe(3);
    expect(await titles(`?limit=2&cursor=${first.nextCursor}`)).toEqual([
      'One',
    ]);
    await read(`${PUBLIC}?cursor=nonsense`).expect(400);

    const filters = (await read(`${PUBLIC}/filters`).expect(200)).body;
    expect(filters.tags.map(({ slug }: Card) => slug)).toEqual(['ai', 'web']);
    expect(filters.types).toHaveLength(2);
  });

  it('relates by shared tags first, then by type', async () => {
    const { slug } = await publish({ title: 'Main', tags: ['AI', 'Web'] });
    await publish({ title: 'Same type', tags: [] });
    await publish({
      title: 'One tag',
      tags: ['AI'],
      typeId: types.get('OPINION'),
    });
    await publish({
      title: 'Both tags',
      tags: ['Web', 'AI'],
      typeId: types.get('OPINION'),
    });
    await publish({
      title: 'Stranger',
      tags: ['Chess'],
      typeId: types.get('OPINION'),
    });
    await draft({ title: 'Unpublished', tags: ['AI', 'Web'] });
    const { related } = (await read(`${PUBLIC}/${slug}`).expect(200)).body;
    expect(related.map(({ title }: Card) => title)).toEqual([
      'Both tags',
      'One tag',
      'Same type',
    ]);
  });

  it('keeps the post but not the profile of someone who left', async () => {
    const { slug } = await publish();
    const inactive = await h.prisma.membershipStatus.findUniqueOrThrow({
      where: { code: 'INACTIVE' },
    });
    await h.prisma.member.update({
      where: { id: author.memberId },
      data: {
        membershipStatusId: inactive.id,
        photoUrl: 'https://x.test/p.webp',
      },
    });
    const { body, text } = await read(`${PUBLIC}/${slug}`).expect(200);
    expect(body.author).toEqual({
      slug: null,
      fullName: 'Ada Author',
      photoUrl: null,
    });
    expect(text).not.toContain('ada@example.org');
    expect(text).not.toContain(author.memberId);
    expect(await titles('?author=ada-author')).toEqual([]);
  });

  it('keeps members to their own work and admins to their section', async () => {
    const { id, submissionId } = await draft();
    for (const method of ['get', 'put', 'delete'] as const) {
      await h
        .call(
          other,
          method,
          `${MINE}/${id}`,
          method === 'put' ? input() : undefined,
        )
        .expect(404);
    }
    await h.call(reviewer, 'get', `${ADMIN}/${id}`).expect(404);
    await submit(submissionId).expect(204);
    await h.call(author, 'get', `${ADMIN}/${id}`).expect(403);
    const refused = await h.call(outside, 'get', `${ADMIN}/${id}`).expect(403);
    expect(refused.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
    expect((await h.call(outside, 'get', QUEUE).expect(200)).body.total).toBe(
      0,
    );
    expect((await h.call(scoped, 'get', QUEUE).expect(200)).body.items).toEqual(
      [expect.objectContaining({ contentType: 'POST', contentId: id })],
    );
    await decide(submissionId, 'start-review', scoped).expect(200);
    await decide(submissionId, 'approve', scoped).expect(200);
  });

  it('checks the form', async () => {
    const cases: [object, string][] = [
      [{ title: 'ab' }, 'title'],
      [{ typeId: author.memberId }, 'typeId'],
      [{ tags: Array.from({ length: 9 }, (_, i) => `t${i}`) }, 'tags'],
      [{ tags: ['x'.repeat(31)] }, 'tags'],
      [{ body: 'x'.repeat(50_001) }, 'body'],
      [{ status: 'APPROVED' }, 'status'],
      [{ slug: 'mine' }, 'slug'],
    ];
    for (const [over, field] of cases) {
      const { body } = await h
        .call(author, 'post', MINE, input(over))
        .expect(400);
      expect(body.details.map((one: { field: string }) => one.field)).toContain(
        field,
      );
    }
    expect(await h.prisma.post.count()).toBe(0);
  });
});
