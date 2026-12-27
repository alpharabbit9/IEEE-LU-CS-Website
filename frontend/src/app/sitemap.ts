import type { MetadataRoute } from 'next';
import { apiRequest } from '@/lib/api/server-client';
import { getServerEnv } from '@/lib/env';

// The API is not there while the website is built.
export const dynamic = 'force-dynamic';

const STATIC_PATHS = [
  '/',
  '/about',
  '/events',
  '/members',
  '/team',
  '/alumni',
  '/achievements',
  '/innovations',
  '/posts',
  '/publications',
  '/gallery',
  '/history',
  '/sponsors',
  '/collaborations',
  '/join',
  '/contact',
  '/verify',
];

const PAGE_SIZE = 48;
/** Far above what the chapter has; only stops an endless loop. */
const MAX_PAGES = 60;
const CACHE = { tags: ['sitemap'], revalidate: 3600 };

interface Page {
  items: { slug: string; publishedAt?: string }[];
  nextCursor: string | null;
}

/** All of a public list. The API leaves out drafts, archived records and closed profiles. */
async function readAll(list: string): Promise<Page['items']> {
  const items: Page['items'] = [];
  let cursor: string | null = null;
  try {
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const query: string = `limit=${PAGE_SIZE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      const answer: Page = await apiRequest<Page>(`${list}?${query}`, {
        cache: CACHE,
      });
      items.push(...answer.items);
      cursor = answer.nextCursor;
      if (!cursor) break;
    }
  } catch {
    // A shorter sitemap is better than none; the crawler comes back.
  }
  return items;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { SITE_URL } = getServerEnv();
  const lists = await Promise.all(
    ['/events', '/posts', '/members', '/alumni', '/gallery'].map(
      async (list) => {
        // Alumni have the same kind of page as every member.
        const path = list === '/alumni' ? '/members' : list;
        return (await readAll(list)).map(({ slug, publishedAt }) => ({
          url: `${SITE_URL}${path}/${slug}`,
          ...(publishedAt && { lastModified: publishedAt }),
        }));
      },
    ),
  );
  return [
    ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...lists.flat(),
  ];
}
