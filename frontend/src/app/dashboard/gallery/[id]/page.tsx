import type { Metadata } from 'next';
import { AlbumEditor } from '@/features/gallery/components/admin/album-editor';
import { requireGalleryAccess } from '@/features/gallery/gallery-access';

export const metadata: Metadata = {
  title: 'Album',
};

/** GAL-05. */
export default async function DashboardAlbumPage({
  params,
}: PageProps<'/dashboard/gallery/[id]'>) {
  return (
    (await requireGalleryAccess()) && <AlbumEditor id={(await params).id} />
  );
}
