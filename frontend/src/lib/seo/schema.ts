import type { PublicEvent } from '@/features/events/types';
import type { PublicMember } from '@/features/members/types';
import type { PublicPost } from '@/features/posts/types';
import { getServerEnv } from '@/lib/env';
import { CHAPTER_NAME, SITE_NAME } from '@/lib/site';

/** schema.org descriptions (Architecture.md §59), only from what the public API already shows. */
const CONTEXT = 'https://schema.org';
const UNIVERSITY = 'Leading University';

const url = (path: string) => new URL(path, getServerEnv().SITE_URL).href;

const chapter = (name: string = CHAPTER_NAME) => ({
  '@type': 'Organization',
  '@id': url('/#chapter'),
  name,
  url: url('/'),
});

export function organizationJsonLd(settings: Record<string, string | null>) {
  const sameAs = ['facebook', 'linkedin', 'github'].flatMap(
    (name) => settings[`chapter.${name}`] ?? [],
  );
  const email = settings['chapter.email'];
  return {
    '@context': CONTEXT,
    ...chapter(settings['chapter.name'] ?? CHAPTER_NAME),
    alternateName: SITE_NAME,
    logo: url('/assets/brand/ieeelogo.png'),
    parentOrganization: {
      '@type': 'CollegeOrUniversity',
      name: settings['chapter.university'] ?? UNIVERSITY,
    },
    ...(email && { email }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}

export function eventJsonLd(event: PublicEvent) {
  const page = url(`/events/${event.slug}`);
  return {
    '@context': CONTEXT,
    '@type': 'Event',
    name: event.title,
    url: page,
    startDate: event.startAt,
    endDate: event.endAt,
    eventStatus: `${CONTEXT}/EventScheduled`,
    eventAttendanceMode: `${CONTEXT}/${event.isOnline ? 'Online' : 'Offline'}EventAttendanceMode`,
    location: event.isOnline
      ? { '@type': 'VirtualLocation', url: event.onlineUrl ?? page }
      : {
          '@type': 'Place',
          name: event.venue ?? UNIVERSITY,
          address: event.venue ?? UNIVERSITY,
        },
    organizer: chapter(),
    ...(event.summary && { description: event.summary }),
    ...(event.bannerUrl && { image: [event.bannerUrl] }),
    ...(event.speakers.length > 0 && {
      performer: event.speakers.map(({ name }) => ({
        '@type': 'Person',
        name,
      })),
    }),
  };
}

export function articleJsonLd(post: PublicPost) {
  const { fullName, slug } = post.author;
  return {
    '@context': CONTEXT,
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt,
    mainEntityOfPage: url(`/posts/${post.slug}`),
    author: {
      '@type': 'Person',
      name: fullName,
      ...(slug && { url: url(`/members/${slug}`) }),
    },
    publisher: chapter(),
    ...(post.coverUrl && { image: [post.coverUrl] }),
  };
}

/** What a member hides is not in the answer, so it cannot be here either (PRIV-04). */
export function personJsonLd(member: PublicMember) {
  const sameAs = (member.links ?? []).map(({ url: link }) => link);
  const held = member.positions.find(({ endDate }) => endDate === null);
  return {
    '@context': CONTEXT,
    '@type': 'Person',
    name: member.fullName,
    url: url(`/members/${member.slug}`),
    [member.membershipStatus === 'ALUMNI' ? 'alumniOf' : 'memberOf']: chapter(),
    ...(held && { jobTitle: held.title }),
    ...(member.photoUrl && { image: member.photoUrl }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}
