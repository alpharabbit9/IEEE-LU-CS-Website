import { getPublicEvent } from '@/features/events/public-events';
import { getPublicMember } from '@/features/members/public-members';
import { getPost } from '@/features/posts/public-posts';
import { shareImage, type ShareText } from '@/lib/seo/share-image';
import { CHAPTER_NAME, SITE_NAME } from '@/lib/site';

const DAY = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'Asia/Dhaka',
});

/** What stands on a picture. Each reader answers a word when there is nothing public to show. */
const TEXTS: Record<string, (slug: string) => Promise<ShareText | null>> = {
  events: async (slug) => {
    const event = await getPublicEvent(slug);
    if (typeof event === 'string') return null;
    const place = event.isOnline ? 'Online' : event.venue;
    return {
      kicker: event.category.name,
      title: event.title,
      detail: [DAY.format(new Date(event.startAt)), place]
        .filter(Boolean)
        .join(' · '),
    };
  },
  posts: async (slug) => {
    const post = await getPost(slug);
    if (typeof post === 'string') return null;
    return {
      kicker: post.type.name,
      title: post.title,
      detail: `By ${post.author.fullName}`,
    };
  },
  members: async (slug) => {
    const member = await getPublicMember(slug);
    if (typeof member === 'string') return null;
    const held = member.positions.find(({ endDate }) => endDate === null);
    return {
      kicker: member.membershipStatus === 'ALUMNI' ? 'Alumni' : 'Member',
      title: member.fullName,
      detail: held?.title ?? SITE_NAME,
    };
  },
};

/** `/og/site`, `/og/events/:slug`, `/og/posts/:slug`, `/og/members/:slug` */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/og/[...path]'>,
): Promise<Response> {
  const { path } = await params;
  if (path.length === 1 && path[0] === 'site') {
    return shareImage({ kicker: SITE_NAME, title: CHAPTER_NAME });
  }
  const [kind, slug] = path;
  const text =
    path.length === 2 && Object.hasOwn(TEXTS, kind)
      ? await TEXTS[kind](slug)
      : null;
  return text ? shareImage(text) : new Response(null, { status: 404 });
}
