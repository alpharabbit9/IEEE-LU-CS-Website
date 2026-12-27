import { slugify } from '../../src/common/text/slug.js';
import { DEMO_ACTOR, DEMO_ASSETS, demoId, type Tx } from './demo-ids.js';
import { daysBefore } from './demo-submissions.js';

type Shape = 'wide' | 'tall' | 'square';

interface DemoAlbum {
  title: string;
  description: string;
  /** Position in the demo events, from 1; the album then takes the year of the event. */
  event?: number;
  daysAgo: number;
  photos: [picture: string, shape: Shape, caption?: string][];
}

/** The size of the pictures in `demo/events`; the other shapes are cut from them. */
const WIDTH = 1280;
const HEIGHT = 720;
const SIZES: Record<Shape, [width: number, height: number]> = {
  wide: [WIDTH, HEIGHT],
  tall: [Math.round(HEIGHT * 0.75), HEIGHT],
  square: [HEIGHT, HEIGHT],
};

const ALBUMS: DemoAlbum[] = [
  {
    title: 'Modern Web Workshop',
    description:
      'Two days, one page each, and a lot of keyboards. Example pictures.',
    event: 7,
    daysAgo: 60,
    photos: [
      ['web-workshop', 'wide', 'The first hour, before the coffee'],
      ['mobile-development', 'tall'],
      ['design-sprint', 'square', 'Drawing it on paper first'],
      ['linux-bootcamp', 'wide'],
      ['machine-learning', 'tall', 'One more try'],
      ['career-talk', 'square'],
      ['cloud-day', 'wide', 'Everything online by five'],
      ['orientation', 'tall'],
    ],
  },
  {
    title: 'Programming Contest Night',
    description: 'Five hours, eleven problems, no internet. Example pictures.',
    event: 6,
    daysAgo: 120,
    photos: [
      ['programming-contest', 'wide', 'Ten minutes to go'],
      ['competitive-programming', 'tall', 'Reading the problem twice'],
      ['hackathon', 'square'],
      ['cyber-security', 'wide'],
      ['programming-contest', 'tall'],
      ['competitive-programming', 'wide', 'The board stays frozen'],
    ],
  },
  {
    title: 'Welcome Day',
    description: 'New faces and old stories. Example pictures.',
    daysAgo: 400,
    photos: [
      ['orientation', 'wide', 'A full room'],
      ['career-talk', 'tall'],
      ['research-seminar', 'square', 'Questions at the end'],
      ['design-sprint', 'wide'],
      ['web-workshop', 'tall'],
    ],
  },
  {
    title: 'Linux and Coffee',
    description: 'Installing things, breaking them, fixing them again.',
    daysAgo: 440,
    photos: [
      ['linux-bootcamp', 'tall', 'It boots'],
      ['cloud-day', 'square'],
      ['cyber-security', 'tall'],
      ['machine-learning', 'wide'],
    ],
  },
];

const ids = (kind: 'album' | 'photo', count: number) =>
  Array.from({ length: count }, (_, index) => demoId(kind, index + 1));

export async function loadGallery(tx: Tx, today: Date): Promise<void> {
  let photo = 0;
  for (const [index, album] of ALBUMS.entries()) {
    const event =
      album.event === undefined
        ? null
        : await tx.event.findUniqueOrThrow({
            where: { id: demoId('event', album.event) },
            select: { id: true, startAt: true },
          });
    const year = (
      event?.startAt ?? daysBefore(today, album.daysAgo)
    ).getUTCFullYear();
    await tx.galleryAlbum.create({
      data: {
        id: demoId('album', index + 1),
        slug: `demo-${slugify(album.title, 'album')}-${year}`,
        title: album.title,
        description: album.description,
        year,
        eventId: event?.id ?? null,
        createdBy: DEMO_ACTOR,
        items: {
          create: album.photos.map(([picture, shape, caption], order) => {
            const [width, height] = SIZES[shape];
            const url =
              shape === 'wide'
                ? `${DEMO_ASSETS}/events/${picture}.webp`
                : `${DEMO_ASSETS}/gallery/${picture}-${shape}.webp`;
            photo += 1;
            return {
              id: demoId('photo', photo),
              type: 'IMAGE',
              url,
              // Not in storage, but every picture has to say where it is.
              storagePath: url,
              width,
              height,
              caption,
              altText: 'Example picture for development',
              displayOrder: order,
            };
          }),
        },
      },
    });
  }
}

/** Also what was added to a demo album by hand: it goes with the album. */
export async function removeGallery(tx: Tx): Promise<void> {
  const albums = ids('album', ALBUMS.length);
  await tx.galleryItem.deleteMany({ where: { albumId: { in: albums } } });
  await tx.galleryAlbum.deleteMany({ where: { id: { in: albums } } });
}
