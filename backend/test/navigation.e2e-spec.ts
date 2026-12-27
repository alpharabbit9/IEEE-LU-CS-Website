import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import request from 'supertest';
import { NavigationQueryService } from '../src/settings/navigation/navigation-query.service.js';
import { createTestUser, type TestUser } from './helpers/access-fixtures.js';
import {
  type AdminHarness,
  resetAdminHarness,
  startAdminHarness,
  stopAdminHarness,
} from './helpers/admin-harness.js';

// Navigation (plan.md Phase 08, ADR 0010): public tree with permission filtering, Super Admin
// create / update / hide / reorder / delete, depth and cycle rules, audit, cache invalidation.
const PUBLIC = '/api/v1/navigation';
const ADMIN = '/api/v1/admin/navigation';

interface TreeItem {
  id: string;
  label: string;
  url: string | null;
  children: TreeItem[];
}

describe('Navigation', () => {
  let h: AdminHarness;
  let superAdmin: TestUser;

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

  /** Creates an item as the Super Admin and returns its id. */
  const add = async (body: Record<string, unknown>): Promise<string> => {
    const response = await h.call(superAdmin, 'post', ADMIN, body).expect(201);
    const all = (response.body.items as TreeItem[]).flatMap((i) => [
      i,
      ...i.children,
    ]);
    const created = all.find((i) => i.label === body.label);
    if (!created) throw new Error(`created item ${String(body.label)} missing`);
    return created.id;
  };

  const publicTree = async (location: string, caller: TestUser | null = null) =>
    (await h.call(caller, 'get', `${PUBLIC}?location=${location}`).expect(200))
      .body.items as TreeItem[];

  const labels = (items: TreeItem[]) =>
    items.map((i) => [i.label, i.children.map((c) => c.label)]);

  const auditCount = () =>
    h.prisma.auditLog.count({
      where: { entityType: { in: ['navigation_item', 'navigation_order'] } },
    });

  beforeAll(async () => {
    h = await startAdminHarness();
  });

  beforeEach(async () => {
    await resetAdminHarness(h);
    // A fixed starting menu: the seed itself grows with every phase (covered by foundation).
    await h.prisma.navigationItem.create({
      data: { location: 'HEADER', label: 'Home', url: '/', displayOrder: 0 },
    });
    // The tables were emptied behind the service's back; drop what it had cached.
    h.app.get(NavigationQueryService).invalidate();
    superAdmin = await user('sam-super', ['MEMBER', 'SUPER_ADMIN']);
  });

  afterAll(async () => {
    await stopAdminHarness(h);
  });

  describe('public read', () => {
    it('serves the header and an empty footer', async () => {
      const response = await h
        .call(null, 'get', `${PUBLIC}?location=HEADER`)
        .expect(200);
      expect(response.body.location).toBe('HEADER');
      expect(labels(response.body.items)).toEqual([['Home', []]]);
      expect(response.body.items[0].url).toBe('/');
      expect(response.headers['cache-control']).toContain('public');
      expect(response.headers.vary).toContain('Authorization');
      expect(await publicTree('FOOTER')).toEqual([]);
    });

    it('rejects a missing or unknown location', async () => {
      await h.call(null, 'get', PUBLIC).expect(400);
      await h.call(null, 'get', `${PUBLIC}?location=SIDEBAR`).expect(400);
    });

    it('builds a footer column: heading without URL, children with links', async () => {
      const chapter = await add({ location: 'FOOTER', label: 'Chapter' });
      await add({
        location: 'FOOTER',
        label: 'About',
        url: '/about',
        parentId: chapter,
      });
      await add({ location: 'FOOTER', label: 'Community' }); // empty heading

      const tree = await publicTree('FOOTER');
      expect(labels(tree)).toEqual([['Chapter', ['About']]]);
      expect(tree[0].url).toBeNull();
    });

    it('shows a permission-gated item only to callers holding the permission (ADM-04)', async () => {
      await add({
        location: 'HEADER',
        label: 'Audit',
        url: '/dashboard/audit',
        requiredPermission: 'audit.read',
      });
      const member = await user('mia-member', ['MEMBER']);
      const executive = await user('eve-exec', ['MEMBER', 'EXECUTIVE_ADMIN']);

      expect(labels(await publicTree('HEADER'))).toEqual([['Home', []]]);
      expect(labels(await publicTree('HEADER', member))).toEqual([
        ['Home', []],
      ]);

      const signedIn = await h
        .call(executive, 'get', `${PUBLIC}?location=HEADER`)
        .expect(200);
      expect(labels(signedIn.body.items)).toEqual([
        ['Home', []],
        ['Audit', []],
      ]);
      expect(signedIn.headers['cache-control']).toBe('private, no-store');

      // A bad token is treated as anonymous rather than refused.
      const forged = await request(h.app.getHttpServer())
        .get(`${PUBLIC}?location=HEADER`)
        .set('Authorization', 'Bearer not-a-real-token')
        .expect(200);
      expect(labels(forged.body.items)).toEqual([['Home', []]]);
    });

    it('reflects a write immediately (cache invalidated on write)', async () => {
      await publicTree('HEADER'); // warm the cache
      await add({ location: 'HEADER', label: 'Events', url: '/events' });
      expect(labels(await publicTree('HEADER'))).toEqual([
        ['Home', []],
        ['Events', []],
      ]);
    });
  });

  describe('access (Super Admin only)', () => {
    it('requires authentication', async () => {
      const response = await h
        .call(null, 'get', `${ADMIN}?location=HEADER`)
        .expect(401);
      expect(response.body.code).toBe('UNAUTHENTICATED');
    });

    it.each([
      ['a Member', ['MEMBER'], []],
      ['a Department Admin', ['MEMBER', 'DEPARTMENT_ADMIN'], ['EVENTS']],
      ['an Executive Admin', ['MEMBER', 'EXECUTIVE_ADMIN'], []],
    ])(
      'refuses %s every admin route with 403',
      async (_label, roles, scopes) => {
        const caller = await user('casey-caller', roles, scopes);
        const home = (await publicTree('HEADER'))[0].id;

        const responses = await Promise.all([
          h.call(caller, 'get', `${ADMIN}?location=HEADER`),
          h.call(caller, 'post', ADMIN, {
            location: 'HEADER',
            label: 'X',
            url: '/x',
          }),
          h.call(caller, 'patch', `${ADMIN}/${home}`, { isVisible: false }),
          h.call(caller, 'put', `${ADMIN}/order`, {
            location: 'HEADER',
            orderedIds: [home],
          }),
          h.call(caller, 'delete', `${ADMIN}/${home}`),
        ]);
        for (const response of responses) {
          expect(response.status).toBe(403);
          expect(response.body.code).toBe('INSUFFICIENT_PERMISSION');
        }
        expect(labels(await publicTree('HEADER'))).toEqual([['Home', []]]);
        expect(await auditCount()).toBe(0);
      },
    );
  });

  describe('admin edits', () => {
    it('lists hidden items too, with their settings', async () => {
      await add({
        location: 'HEADER',
        label: 'Draft',
        url: '/draft',
        isVisible: false,
      });
      const response = await h
        .call(superAdmin, 'get', `${ADMIN}?location=HEADER`)
        .expect(200);
      expect(response.body.items).toHaveLength(2);
      expect(response.body.items[1]).toMatchObject({
        label: 'Draft',
        isVisible: false,
        displayOrder: 1,
        requiredPermission: null,
      });
      expect(labels(await publicTree('HEADER'))).toEqual([['Home', []]]);
    });

    it.each([
      ['javascript:', 'javascript:alert(1)'],
      ['protocol-relative', '//evil.example'],
      ['http', 'http://example.org'],
      ['relative', 'events'],
    ])('rejects a %s URL with 400', async (_label, url) => {
      const response = await h
        .call(superAdmin, 'post', ADMIN, {
          location: 'HEADER',
          label: 'X',
          url,
        })
        .expect(400);
      expect(response.body.code).toBe('VALIDATION_ERROR');
      expect(await auditCount()).toBe(0);
    });

    it('rejects an unknown permission code', async () => {
      const response = await h
        .call(superAdmin, 'post', ADMIN, {
          location: 'HEADER',
          label: 'X',
          url: '/x',
          requiredPermission: 'nothing.here',
        })
        .expect(422);
      expect(response.body.code).toBe('UNKNOWN_PERMISSION');
    });

    it('enforces two levels, no cycles, same location and child links', async () => {
      const more = await add({ location: 'HEADER', label: 'More' });
      const history = await add({
        location: 'HEADER',
        label: 'History',
        url: '/history',
        parentId: more,
      });
      const footer = await add({ location: 'FOOTER', label: 'Chapter' });
      const home = (await publicTree('HEADER'))[0].id;
      const before = await auditCount();

      const expectCode = async (
        pending: request.Test,
        code: string,
      ): Promise<void> => {
        const response = await pending.expect(422);
        expect(response.body.code).toBe(code);
      };

      // A third level.
      await expectCode(
        h.call(superAdmin, 'post', ADMIN, {
          location: 'HEADER',
          label: 'Deep',
          url: '/deep',
          parentId: history,
        }),
        'NAVIGATION_DEPTH_EXCEEDED',
      );
      // An item with children cannot go under another item.
      await expectCode(
        h.call(superAdmin, 'patch', `${ADMIN}/${more}`, { parentId: home }),
        'NAVIGATION_DEPTH_EXCEEDED',
      );
      await expectCode(
        h.call(superAdmin, 'patch', `${ADMIN}/${more}`, { parentId: more }),
        'NAVIGATION_CYCLE',
      );
      await expectCode(
        h.call(superAdmin, 'post', ADMIN, {
          location: 'HEADER',
          label: 'Cross',
          url: '/x',
          parentId: footer,
        }),
        'NAVIGATION_PARENT_INVALID',
      );
      await expectCode(
        h.call(superAdmin, 'post', ADMIN, {
          location: 'HEADER',
          label: 'No link',
          parentId: more,
        }),
        'NAVIGATION_URL_REQUIRED',
      );
      await expectCode(
        h.call(superAdmin, 'patch', `${ADMIN}/${history}`, { url: null }),
        'NAVIGATION_URL_REQUIRED',
      );
      await h
        .call(
          superAdmin,
          'patch',
          `${ADMIN}/00000000-0000-4000-8000-000000000000`,
          {
            label: 'Ghost',
          },
        )
        .expect(404);

      expect(await auditCount()).toBe(before);
    });

    it('refuses two concurrent moves that together would nest three levels', async () => {
      const a = await add({ location: 'HEADER', label: 'A', url: '/a' });
      const b = await add({ location: 'HEADER', label: 'B', url: '/b' });

      const [first, second] = await Promise.all([
        h.call(superAdmin, 'patch', `${ADMIN}/${a}`, { parentId: b }),
        h.call(superAdmin, 'patch', `${ADMIN}/${b}`, { parentId: a }),
      ]);
      expect([first.status, second.status].sort()).toEqual([200, 422]);

      const rows = await h.prisma.navigationItem.findMany({
        where: { id: { in: [a, b] } },
        select: { parentId: true },
      });
      expect(rows.filter((row) => row.parentId !== null)).toHaveLength(1);
    });

    it('edits, moves, hides, reorders and deletes with an audit row for each', async () => {
      const more = await add({ location: 'HEADER', label: 'More' });
      const events = await add({
        location: 'HEADER',
        label: 'Events',
        url: '/events',
      });
      const home = (await publicTree('HEADER'))[0].id;

      await h
        .call(superAdmin, 'patch', `${ADMIN}/${events}`, {
          label: 'Our Events',
          parentId: more,
        })
        .expect(200);
      expect(labels(await publicTree('HEADER'))).toEqual([
        ['Home', []],
        ['More', ['Our Events']],
      ]);

      // Hiding a parent hides its children.
      await h
        .call(superAdmin, 'patch', `${ADMIN}/${more}`, { isVisible: false })
        .expect(200);
      expect(labels(await publicTree('HEADER'))).toEqual([['Home', []]]);
      await h
        .call(superAdmin, 'patch', `${ADMIN}/${more}`, { isVisible: true })
        .expect(200);

      // Reorder the top level.
      const mismatch = await h
        .call(superAdmin, 'put', `${ADMIN}/order`, {
          location: 'HEADER',
          orderedIds: [more],
        })
        .expect(422);
      expect(mismatch.body.code).toBe('NAVIGATION_ORDER_MISMATCH');
      await h
        .call(superAdmin, 'put', `${ADMIN}/order`, {
          location: 'HEADER',
          orderedIds: [more, home],
        })
        .expect(200);
      expect(labels(await publicTree('HEADER'))).toEqual([
        ['More', ['Our Events']],
        ['Home', []],
      ]);

      // A parent with children cannot be deleted; a leaf can.
      const blocked = await h
        .call(superAdmin, 'delete', `${ADMIN}/${more}`)
        .expect(422);
      expect(blocked.body.code).toBe('NAVIGATION_ITEM_HAS_CHILDREN');
      await h.call(superAdmin, 'delete', `${ADMIN}/${events}`).expect(200);
      expect(
        await h.prisma.navigationItem.findUnique({ where: { id: events } }),
      ).toBeNull();

      const audit = await h.prisma.auditLog.findMany({
        where: { entityType: { in: ['navigation_item', 'navigation_order'] } },
        orderBy: { createdAt: 'asc' },
        select: {
          action: true,
          entityType: true,
          actorUserId: true,
          beforeData: true,
          afterData: true,
        },
      });
      expect(audit.map((a) => [a.entityType, a.action])).toEqual([
        ['navigation_item', 'CREATE'],
        ['navigation_item', 'CREATE'],
        ['navigation_item', 'UPDATE'],
        ['navigation_item', 'UPDATE'],
        ['navigation_item', 'UPDATE'],
        ['navigation_order', 'UPDATE'],
        ['navigation_item', 'DELETE'],
      ]);
      expect(audit.every((a) => a.actorUserId === superAdmin.userId)).toBe(
        true,
      );
      // Readable: the parent is named by label, never by id (ADM-01).
      expect(audit[2].beforeData).toMatchObject({
        label: 'Events',
        parent: null,
      });
      expect(audit[2].afterData).toMatchObject({
        label: 'Our Events',
        parent: 'More',
      });
      expect(audit[5]).toMatchObject({
        beforeData: { order: ['Home', 'More'] },
        afterData: { order: ['More', 'Home'] },
      });
      expect(audit[6].beforeData).toMatchObject({
        label: 'Our Events',
        url: '/events',
      });
      // About fifteen sequential round trips to the remote test database.
    }, 120_000);
  });
});
