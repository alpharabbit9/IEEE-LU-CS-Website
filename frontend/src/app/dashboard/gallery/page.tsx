import type { Metadata } from 'next';
import { AlbumsView } from '@/features/gallery/components/admin/albums-view';
import { requireGalleryAccess } from '@/features/gallery/gallery-access';

export const metadata: Metadata = {
  title: 'Gallery',
};

/** GAL-05, ADM-03. */
export default async function DashboardGalleryPage() {
  return (await requireGalleryAccess()) && <AlbumsView />;
}
