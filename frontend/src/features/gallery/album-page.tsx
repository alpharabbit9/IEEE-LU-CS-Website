import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { pageMetadata } from '@/lib/seo/metadata';
import { AlbumView } from './components/public/album-view';
import { getAlbum, readGalleryQuery } from './public-gallery';

type Search = Promise<Record<string, string | string[] | undefined>>;

/** An album has two addresses: its own, and the one of its event. Both show the same page. */
export async function albumMetadata(path: string): Promise<Metadata> {
  const album = await getAlbum(path);
  if (typeof album === 'string') {
    return { title: 'Gallery' };
  }
  return pageMetadata({
    // The event's address of an album shows the same page; this one counts.
    path: `/gallery/${album.slug}`,
    title: `${album.title} · Gallery`,
    description: album.description ?? `Photos and videos: ${album.title}.`,
  });
}

export async function AlbumPage({
  path,
  searchParams,
}: {
  path: string;
  searchParams: Search;
}) {
  const { cursor } = readGalleryQuery(await searchParams);
  const album = await getAlbum(path, cursor);
  if (album === 'missing') notFound();
  if (album === 'unavailable') {
    return (
      <LoadProblem>
        This album could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return <AlbumView album={album} path={path} cursor={cursor} />;
}
