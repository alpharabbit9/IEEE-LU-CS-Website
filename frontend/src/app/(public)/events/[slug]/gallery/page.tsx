import { AlbumPage, albumMetadata } from '@/features/gallery/album-page';

type Props = PageProps<'/events/[slug]/gallery'>;

const pathOf = async (params: Props['params']) =>
  `/events/${encodeURIComponent((await params).slug)}/gallery`;

export const generateMetadata = async ({ params }: Props) =>
  albumMetadata(await pathOf(params));

/** GAL-06: the album of an event, at the event's own address. */
export default async function EventGalleryPage({
  params,
  searchParams,
}: Props) {
  return <AlbumPage path={await pathOf(params)} searchParams={searchParams} />;
}
