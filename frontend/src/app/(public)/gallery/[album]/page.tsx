import { AlbumPage, albumMetadata } from '@/features/gallery/album-page';

type Props = PageProps<'/gallery/[album]'>;

const pathOf = async (params: Props['params']) =>
  `/gallery/${encodeURIComponent((await params).album)}`;

export const generateMetadata = async ({ params }: Props) =>
  albumMetadata(await pathOf(params));

/** GAL-01..04. */
export default async function GalleryAlbumPage({
  params,
  searchParams,
}: Props) {
  return <AlbumPage path={await pathOf(params)} searchParams={searchParams} />;
}
