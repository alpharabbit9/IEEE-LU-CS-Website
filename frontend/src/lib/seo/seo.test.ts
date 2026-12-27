/**
 * @jest-environment node
 */
import type { PublicEvent } from '@/features/events/types';
import type { PublicMember } from '@/features/members/types';
import type { PublicPost } from '@/features/posts/types';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { apiRequest } from '@/lib/api/server-client';
import { getServerEnv } from '@/lib/env';
import { resolveTokens } from '@/styles/parse-css-tokens';
import { JsonLd } from './json-ld';
import { pageMetadata } from './metadata';
import {
  articleJsonLd,
  eventJsonLd,
  organizationJsonLd,
  personJsonLd,
} from './schema';
import { SHARE_COLORS } from './share-colors';

jest.mock('next/server', () => ({ connection: () => Promise.resolve() }));
jest.mock('@/lib/api/server-client', () => ({ apiRequest: jest.fn() }));
jest.mock('@/lib/env', () => ({ getServerEnv: jest.fn() }));

const api = apiRequest as jest.MockedFunction<typeof apiRequest>;
const runAs = (APP_ENV: string) =>
  jest.mocked(getServerEnv).mockReturnValue({
    APP_ENV,
    SITE_URL: 'https://chapter.example',
  } as ReturnType<typeof getServerEnv>);
beforeEach(() => runAs('production'));

it('draws share pictures in the colours of the design tokens', () => {
  expect(resolveTokens('light')).toMatchObject(SHARE_COLORS);
});

describe('pageMetadata', () => {
  it('gives every page its address, its words and a picture', () => {
    expect(
      pageMetadata({ title: 'Events', description: 'All.', path: '/events' }),
    ).toMatchObject({
      title: 'Events',
      alternates: { canonical: '/events' },
      openGraph: {
        title: 'Events',
        description: 'All.',
        url: '/events',
        images: [{ url: '/og/site', width: 1200, height: 630 }],
      },
      twitter: { card: 'summary_large_image' },
    });
  });
});

describe('structured data', () => {
  it('describes the chapter with only the details that are filled in', () => {
    const data = organizationJsonLd({
      'chapter.name': 'Our chapter',
      'chapter.email': null,
      'chapter.facebook': 'https://facebook.com/us',
    });
    expect(data).toMatchObject({
      '@type': 'Organization',
      name: 'Our chapter',
      sameAs: ['https://facebook.com/us'],
    });
    expect(data).not.toHaveProperty('email');
  });

  const event = {
    slug: 'rust-2026',
    title: 'Rust night',
    startAt: '2026-03-01T04:00:00.000Z',
    endAt: '2026-03-01T06:00:00.000Z',
    venue: 'Room 1',
    isOnline: false,
    speakers: [{ name: 'Ada' }],
  } as unknown as PublicEvent;

  it('describes an event with its place, or with its link when it is online', () => {
    expect(eventJsonLd(event)).toMatchObject({
      '@type': 'Event',
      startDate: event.startAt,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: { '@type': 'Place', name: 'Room 1' },
      performer: [{ '@type': 'Person', name: 'Ada' }],
    });
    expect(
      eventJsonLd({ ...event, isOnline: true, onlineUrl: null }).location,
    ).toEqual({
      '@type': 'VirtualLocation',
      url: 'https://chapter.example/events/rust-2026',
    });
  });

  it('names the author, linked only where there is a profile', () => {
    const post = {
      slug: 'a',
      title: 'A',
      excerpt: 'E',
      publishedAt: event.startAt,
      author: { fullName: 'Ada', slug: null },
    } as unknown as PublicPost;
    expect(articleJsonLd(post).author).toEqual({
      '@type': 'Person',
      name: 'Ada',
    });
  });

  it('says of a member only what the profile shows', () => {
    const member = {
      slug: 'ada',
      fullName: 'Ada',
      email: 'ada@example.org',
      phone: '1',
      photoUrl: null,
      links: [],
      membershipStatus: 'ALUMNI',
      positions: [{ title: 'Chair', endDate: '2025-01-01' }],
    } as unknown as PublicMember;
    const data = personJsonLd(member);
    expect(data).toHaveProperty('alumniOf');
    expect(data).not.toHaveProperty('jobTitle');
    expect(JSON.stringify(data)).not.toContain('ada@example.org');
  });

  it('cannot be ended by a text inside it', () => {
    const element = JsonLd({ data: { name: '</script><script>alert(1)' } });
    expect(element.props.dangerouslySetInnerHTML.__html).not.toContain('<');
  });
});

describe('sitemap', () => {
  it('follows every page of the public lists and files alumni under members', async () => {
    api.mockImplementation((path) => {
      const page = (slug: string, nextCursor: string | null = null) =>
        Promise.resolve({ items: [{ slug }], nextCursor });
      if (path.startsWith('/events'))
        return path.includes('cursor=n%2F2') ? page('b') : page('a', 'n/2');
      if (path.startsWith('/alumni')) return page('old');
      if (path.startsWith('/posts')) return Promise.reject(new Error('down'));
      return page('x');
    });
    const urls = (await sitemap()).map(({ url }) => url);
    expect(urls).toEqual(
      expect.arrayContaining([
        'https://chapter.example/',
        'https://chapter.example/events/a',
        'https://chapter.example/events/b',
        'https://chapter.example/members/old',
        'https://chapter.example/gallery/x',
      ]),
    );
    expect(urls.join()).not.toMatch(/dashboard|\/me(,|$|\/)|login/);
  });
});

describe('robots', () => {
  it('keeps crawlers out of private areas, but not out of /members', async () => {
    const { rules, sitemap: map } = await robots();
    const { disallow } = rules as { disallow: string[] };
    expect(disallow).toEqual(
      expect.arrayContaining(['/dashboard', '/me/', '/api/', '/login']),
    );
    expect(disallow.some((rule) => '/members'.startsWith(rule))).toBe(false);
    expect(map).toBe('https://chapter.example/sitemap.xml');
  });

  it('lets nobody into a copy that is not the real website', async () => {
    runAs('staging');
    expect((await robots()).rules).toEqual({ userAgent: '*', disallow: '/' });
  });
});
