import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import sharp from 'sharp';
import type { AdminAlbumDto } from '../src/archive/gallery/dto/gallery.dto.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Gallery API (plan.md Phase 37, ADR 0035), with storage on the local fake.
const ADMIN = '/api/v1/admin/gallery';
const PUBLIC = '/api/v1/gallery';
const VIDEO = 'https://youtu.be/abcDEF12345';

describe('Gallery', () => {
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
  const addAlbum = async (body: object = {}): Promise<AdminAlbumDto> =>
    (
      await h
        .call(admin, 'post', `${ADMIN}/albums`, {
          title: 'Web Workshop',
          year: 2026,
          ...body,
        })
        .expect(201)
    ).body;
  const addEvent = async (published = true) => {
    const category = await h.prisma.eventCategory.findFirstOrThrow();
    return h.prisma.event.create({
      data: {
        slug: 'web-workshop-2026',
        title: 'Web Workshop',
        categoryId: category.id,
        startAt: new Date('2026-03-01T04:00:00Z'),
        endAt: new Date('2026-03-01T08:00:00Z'),
        venue: 'Room 1',
        publishedAt: published ? new Date() : null,
        createdBy: admin.userId,
        updatedBy: admin.userId,
      },
    });
  };
  const photo = (width = 60) =>
    sharp({
      create: { width, height: 30, channels: 3, background: '#123456' },
    })
      .withExif({ IFD0: { Make: 'SecretCamera' } })
      .jpeg()
      .toBuffer();
  const tickets = async (albumId: string, count = 1) =>
    (
      await h
        .call(admin, 'post', `${ADMIN}/albums/${albumId}/uploads`, { count })
        .expect(201)
    ).body as {
      uploads: { uploadId: string; url: string }[];
      firstOrder: number;
    };
  /** What the browser does: no session, only the address it was given. */
  const send = (url: string, data: Buffer) =>
    fetch(url, { method: 'PUT', body: new Uint8Array(data) });
  const finish = (albumId: string, uploadId: string, body: object = {}) =>
    h.call(admin, 'post', `${ADMIN}/albums/${albumId}/photos`, {
      uploadId,
      displayOrder: 0,
      ...body,
    });
  const addPhoto = async (albumId: string, body: object = {}) => {
    const { uploads, firstOrder } = await tickets(albumId);
    await send(uploads[0].url, await photo());
    const response = await finish(albumId, uploads[0].uploadId, {
      displayOrder: firstOrder,
      ...body,
    }).expect(201);
    return response.body as { id: string; url: string; caption: string };
  };
  const addVideo = (albumId: string, url = VIDEO) =>
    h.call(admin, 'post', `${ADMIN}/albums/${albumId}/videos`, { url });
  const keys = () => h.supabase.storedObjects().map(({ key }) => key);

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

  describe('photos', () => {
    it('is private until checked, then public without metadata', async () => {
      const { id, slug } = await addAlbum();
      const { uploads } = await tickets(id);
      const original = await photo(4000);
      expect(original.includes('SecretCamera')).toBe(true);
      await send(uploads[0].url, original);
      expect(keys()).toEqual([
        `private-files/uploads/gallery/${id}/${uploads[0].uploadId}`,
      ]);

      const { body } = await finish(id, uploads[0].uploadId, {
        caption: ' First row ',
        takenAt: '2026-03-01',
      }).expect(201);
      expect(body).toMatchObject({
        id: uploads[0].uploadId,
        type: 'IMAGE',
        width: 2560,
        caption: 'First row',
        takenAt: '2026-03-01',
      });
      const [stored] = h.supabase.storedObjects();
      expect(keys()).toHaveLength(1);
      expect(stored.key).toMatch(/^public-assets\/gallery\//);
      expect(stored.data.includes('SecretCamera')).toBe(false);

      const { body: album } = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(Object.keys(album.items[0]).sort()).toEqual([
        'altText',
        'caption',
        'height',
        'id',
        'type',
        'url',
        'width',
      ]);
    });

    it('gives the same photo when the last step is repeated', async () => {
      const { id } = await addAlbum();
      const { uploads } = await tickets(id);
      await send(uploads[0].url, await photo());
      const first = await finish(id, uploads[0].uploadId).expect(201);
      const again = await finish(id, uploads[0].uploadId).expect(201);
      expect(again.body).toEqual(first.body);
      expect(await h.prisma.galleryItem.count()).toBe(1);
      expect(keys()).toHaveLength(1);
    });

    it('refuses what never arrived, is no picture or is too large', async () => {
      const { id } = await addAlbum();
      const { uploads } = await tickets(id, 3);
      const [missing, text, large] = uploads;
      const code = async (uploadId: string, status: number) =>
        (await finish(id, uploadId).expect(status)).body.code;

      expect(await code(missing.uploadId, 422)).toBe('UPLOAD_NOT_FOUND');
      await send(text.url, Buffer.from('<svg onload="alert(1)"/>'));
      expect(await code(text.uploadId, 400)).toBe('UNSUPPORTED_IMAGE');
      expect(keys()).toEqual([]);
      await send(large.url, Buffer.alloc(15 * 1024 * 1024 + 1));
      expect(await code(large.uploadId, 413)).toBe('PAYLOAD_TOO_LARGE');
      expect(await h.prisma.galleryItem.count()).toBe(0);
    });

    it('cannot finish an upload in another album', async () => {
      const one = await addAlbum();
      const other = await addAlbum({ title: 'Other' });
      const { uploads } = await tickets(one.id);
      await send(uploads[0].url, await photo());
      await finish(other.id, uploads[0].uploadId).expect(422);
    });

    it('forgets a cancelled upload, and says when storage is down', async () => {
      const { id } = await addAlbum();
      const { uploads } = await tickets(id);
      await send(uploads[0].url, await photo());
      await h
        .call(
          admin,
          'delete',
          `${ADMIN}/albums/${id}/uploads/${uploads[0].uploadId}`,
        )
        .expect(204);
      expect(keys()).toEqual([]);
      h.supabase.failStorage(true);
      await h
        .call(admin, 'post', `${ADMIN}/albums/${id}/uploads`, { count: 1 })
        .expect(503);
    });
  });

  describe('videos', () => {
    it('takes YouTube and Vimeo, and nothing else', async () => {
      const { id } = await addAlbum();
      const { body } = await addVideo(id).expect(201);
      expect(body.url).toBe(
        'https://www.youtube-nocookie.com/embed/abcDEF12345',
      );
      await addVideo(id, 'https://evil.example/embed/abcDEF12345').expect(400);
    });
  });

  describe('order and cover', () => {
    it('orders the whole album or nothing', async () => {
      const { id, slug } = await addAlbum();
      const a = await addPhoto(id, { caption: 'a' });
      const b = await addPhoto(id, { caption: 'b' });
      const c = await addPhoto(id, { caption: 'c' });
      const order = (itemIds: string[]) =>
        h.call(admin, 'put', `${ADMIN}/albums/${id}/order`, { itemIds });
      await order([c.id, a.id]).expect(400);
      await order([c.id, a.id, b.id]).expect(200);

      const first = await h.call(null, 'get', `${PUBLIC}/${slug}?limit=2`);
      const captions = (body: { items: { caption: string }[] }) =>
        body.items.map(({ caption }) => caption);
      expect(captions(first.body)).toEqual(['c', 'a']);
      const next = await h.call(
        null,
        'get',
        `${PUBLIC}/${slug}?limit=2&cursor=${first.body.nextCursor}`,
      );
      expect(captions(next.body)).toEqual(['b']);
      expect(next.body.nextCursor).toBeNull();
    });

    it('falls back to the first photo once the cover is removed', async () => {
      const { id } = await addAlbum();
      const first = await addPhoto(id);
      const cover = await addPhoto(id);
      const list = async () =>
        (await h.call(null, 'get', PUBLIC).expect(200)).body.items[0];
      const set = (itemId: string | null) =>
        h.call(admin, 'put', `${ADMIN}/albums/${id}/cover`, { itemId });
      await set(cover.id).expect(200);
      expect((await list()).coverUrl).toBe(cover.url);
      await h.call(admin, 'delete', `${ADMIN}/items/${cover.id}`).expect(204);
      expect(await list()).toMatchObject({
        coverUrl: first.url,
        itemCount: 1,
      });
      await h
        .call(admin, 'post', `${ADMIN}/items/${cover.id}/restore`)
        .expect(200);
      expect((await list()).itemCount).toBe(2);
      const video = await addVideo(id);
      await set(video.body.id).expect(404);
    });
  });

  describe('albums', () => {
    it('lists by year and page, and never an empty or removed one', async () => {
      await addAlbum({ title: 'Empty' });
      for (const [title, year] of [
        ['Old', 2024],
        ['First', 2026],
        ['Second', 2026],
      ] as const) {
        await addVideo((await addAlbum({ title, year })).id).expect(201);
      }
      const page = async (query: string) =>
        (await h.call(null, 'get', `${PUBLIC}?${query}`).expect(200)).body;
      const titles = (body: { items: { title: string }[] }) =>
        body.items.map(({ title }) => title);
      const first = await page('limit=2');
      expect(titles(first)).toEqual(['Second', 'First']);
      expect(first.total).toBe(3);
      expect(titles(await page(`limit=2&cursor=${first.nextCursor}`))).toEqual([
        'Old',
      ]);
      expect(titles(await page('year=2024'))).toEqual(['Old']);
      expect((await h.call(null, 'get', `${PUBLIC}/years`)).body).toEqual([
        2026, 2024,
      ]);
      await h.call(null, 'get', `${PUBLIC}/empty-2026`).expect(404);
      await h.call(null, 'get', `${PUBLIC}?cursor=nonsense`).expect(400);
    });

    it('is linked with its event both ways, while the event is public', async () => {
      const event = await addEvent();
      const { id, slug } = await addAlbum({ eventId: event.id });
      const eventPage = async () =>
        (await h.call(null, 'get', `/api/v1/events/${event.slug}`)).body;
      expect((await eventPage()).albumSlug).toBeNull();
      await addVideo(id).expect(201);
      expect((await eventPage()).albumSlug).toBe(slug);
      const ofEvent = `/api/v1/events/${event.slug}/gallery`;
      const { body } = await h.call(null, 'get', ofEvent).expect(200);
      expect(body.event).toEqual({ slug: event.slug, title: event.title });

      await h
        .call(admin, 'post', `${ADMIN}/albums`, {
          title: 'Twice',
          year: 2026,
          eventId: event.id,
        })
        .expect(409);

      await h.prisma.event.update({
        where: { id: event.id },
        data: { publishedAt: null },
      });
      await h.call(null, 'get', ofEvent).expect(404);
      const hidden = await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(200);
      expect(hidden.body.event).toBeNull();
    });

    it('goes and comes back with everything in it, and keeps its address', async () => {
      const { id, slug } = await addAlbum();
      await addVideo(id).expect(201);
      const path = `${ADMIN}/albums/${id}`;
      await h.call(admin, 'patch', path, { title: 'Renamed' }).expect(200);
      await h.call(admin, 'delete', path).expect(204);
      await h.call(null, 'get', `${PUBLIC}/${slug}`).expect(404);
      await addVideo(id).expect(404);
      const removed = await h.call(
        admin,
        'get',
        `${ADMIN}/albums?removed=true`,
      );
      expect(removed.body.total).toBe(1);
      await h.call(admin, 'post', `${path}/restore`).expect(200);
      const { body } = await h.call(null, 'get', `${PUBLIC}/${slug}`);
      expect(body).toMatchObject({ title: 'Renamed', itemCount: 1 });

      const actions = await h.prisma.auditLog.findMany({
        where: { entityType: { startsWith: 'gallery' } },
        orderBy: { createdAt: 'asc' },
        select: { action: true, entityType: true },
      });
      expect(actions.map((a) => `${a.entityType} ${a.action}`)).toEqual([
        'gallery_album CREATE',
        'gallery_item CREATE',
        'gallery_album UPDATE',
        'gallery_album DELETE',
        'gallery_album RESTORE',
      ]);
    });

    it('checks what it is given', async () => {
      const post = (body: object) =>
        h.call(admin, 'post', `${ADMIN}/albums`, body);
      await post({ title: 'x', year: 2026 }).expect(400);
      await post({ title: 'Fine title', year: 1200 }).expect(400);
      await post({
        title: 'Fine title',
        year: 2026,
        eventId: '00000000-0000-4000-8000-000000000000',
      }).expect(400);
    });
  });

  it('is for the gallery section only', async () => {
    const media = await user('mia-media', ['DEPARTMENT_ADMIN'], ['GALLERY']);
    const events = await user('eve-events', ['DEPARTMENT_ADMIN'], ['EVENTS']);
    const member = await user('max-member', ['MEMBER']);
    const list = `${ADMIN}/albums`;
    await h.call(null, 'get', list).expect(401);
    await h.call(member, 'get', list).expect(403);
    const denied = await h.call(events, 'get', list).expect(403);
    expect(denied.body.code).toBe('RESOURCE_OUTSIDE_ADMIN_SCOPE');
    await h.call(media, 'get', list).expect(200);
  });
});
