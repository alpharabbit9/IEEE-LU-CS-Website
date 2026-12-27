'use client';

import { useRouter } from 'next/navigation';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink, TextLink } from '@/components/ui/text-link';
import { useNotify } from '@/components/ui/toast';
import { galleryErrorMessage } from '../../error-messages';
import { useAlbum, useChangeGallery } from '../../hooks/use-gallery';
import { AddVideo } from './add-video';
import { AlbumForm } from './album-form';
import { AlbumItems } from './album-items';
import { PhotoUploader } from './photo-uploader';

/** `/dashboard/gallery/[id]` (GAL-05). */
export function AlbumEditor({ id }: { id: string }) {
  const { data: album, isPending, error } = useAlbum(id);
  const change = useChangeGallery();
  const notify = useNotify();
  const router = useRouter();
  return (
    <div className="flex flex-col gap-xl">
      <BackLink href="/dashboard/gallery">All albums</BackLink>
      {isPending && (
        <div className="flex flex-col gap-md">
          <span className="sr-only" role="status">
            Loading the album…
          </span>
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}
      {error && !album && (
        <Alert variant="error">{galleryErrorMessage(error)}</Alert>
      )}
      {album && (
        <>
          <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-col gap-xs">
              <h1 className="type-h1 break-words text-primary">
                {album.title}
              </h1>
              {album.items.length > 0 && !album.deletedAt && (
                <TextLink href={`/gallery/${album.slug}`}>
                  See it on the website
                </TextLink>
              )}
            </div>
            {!album.deletedAt && (
              <ConfirmDialog
                trigger={<Button variant="secondary">Remove album</Button>}
                title="Remove this album?"
                text="It disappears from the website with everything in it. You can restore it later."
                confirm="Remove album"
                destructive
                onConfirm={async () => {
                  await change.mutateAsync({ kind: 'remove', id });
                  notify('Album removed', album.title);
                  router.push('/dashboard/gallery');
                }}
                errorMessage={galleryErrorMessage}
              />
            )}
          </div>
          {album.deletedAt ? (
            <Alert variant="error">
              This album was removed. Restore it from the list of removed
              albums.
            </Alert>
          ) : (
            <>
              <section
                aria-labelledby="photos"
                className="flex flex-col gap-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-md">
                  <h2 id="photos" className="type-h2 text-primary">
                    Photos and videos
                  </h2>
                  <AddVideo albumId={id} />
                </div>
                <PhotoUploader albumId={id} />
                <AlbumItems album={album} />
              </section>
              <section
                aria-labelledby="details"
                className="flex max-w-160 flex-col gap-md"
              >
                <h2 id="details" className="type-h2 text-primary">
                  Album details
                </h2>
                <AlbumForm album={album} onSaved={() => undefined} />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
