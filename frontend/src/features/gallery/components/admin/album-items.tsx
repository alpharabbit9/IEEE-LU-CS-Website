'use client';

import {
  ArrowLeft,
  ArrowRight,
  Images,
  Pencil,
  Play,
  Star,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import { type ReactNode, useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { useNotify } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { galleryErrorMessage } from '../../error-messages';
import { itemAlt } from '../../gallery-text';
import { type GalleryChange, useChangeGallery } from '../../hooks/use-gallery';
import type { AdminAlbum, AdminItem } from '../../types';
import { ItemDialog } from './item-dialog';

const ICON_BUTTON = buttonClassName('ghost', undefined, 'icon');

/** The photos and videos of an album: order, cover, details, removal (GAL-05). */
export function AlbumItems({ album }: { album: AdminAlbum }) {
  const { items } = album;
  const change = useChangeGallery();
  const notify = useNotify();
  const [error, setError] = useState<string | null>(null);
  const cover =
    album.coverUrl ?? items.find(({ type }) => type === 'IMAGE')?.url;

  const run = async (what: GalleryChange) => {
    setError(null);
    try {
      await change.mutateAsync(what);
    } catch (caught) {
      setError(galleryErrorMessage(caught));
    }
  };
  const move = (from: number, to: number) => {
    const itemIds = items.map(({ id }) => id);
    itemIds.splice(to, 0, ...itemIds.splice(from, 1));
    return run({ kind: 'order', id: album.id, itemIds });
  };
  if (items.length === 0) {
    return (
      <EmptyList icon={Images}>
        Nothing here yet. Visitors see this album once it has a photo or video.
      </EmptyList>
    );
  }
  return (
    <div className="flex flex-col gap-md">
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <ol
        aria-label="Photos and videos"
        className="grid gap-md sm:grid-cols-2 xl:grid-cols-3"
      >
        {items.map((item, index) => {
          const name = `${item.type === 'IMAGE' ? 'photo' : 'video'} ${index + 1}`;
          const isCover = item.type === 'IMAGE' && item.url === cover;
          return (
            <li
              key={item.id}
              className={cn(CARD, 'flex flex-col overflow-hidden')}
            >
              <ItemPicture item={item} album={album.title}>
                {isCover && (
                  <span className="absolute top-sm left-sm">
                    <Badge>Cover</Badge>
                  </span>
                )}
              </ItemPicture>
              <p
                className={cn(
                  'truncate px-md pt-sm type-small',
                  item.caption ? 'text-primary' : 'text-muted',
                )}
              >
                {item.caption ?? 'No caption'}
              </p>
              <div className="flex items-center p-xs">
                <button
                  type="button"
                  aria-label={`Move ${name} earlier`}
                  disabled={index === 0 || change.isPending}
                  onClick={() => move(index, index - 1)}
                  className={ICON_BUTTON}
                >
                  <ArrowLeft aria-hidden strokeWidth={1.5} className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${name} later`}
                  disabled={index === items.length - 1 || change.isPending}
                  onClick={() => move(index, index + 1)}
                  className={ICON_BUTTON}
                >
                  <ArrowRight
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-5"
                  />
                </button>
                {item.type === 'IMAGE' && !isCover && (
                  <button
                    type="button"
                    aria-label={`Use ${name} as the cover`}
                    disabled={change.isPending}
                    onClick={() =>
                      run({ kind: 'cover', id: album.id, itemId: item.id })
                    }
                    className={ICON_BUTTON}
                  >
                    <Star aria-hidden strokeWidth={1.5} className="size-5" />
                  </button>
                )}
                <span className="ml-auto flex">
                  <ItemDialog
                    item={item}
                    trigger={
                      <button
                        type="button"
                        aria-label={`Edit ${name}`}
                        className={ICON_BUTTON}
                      >
                        <Pencil
                          aria-hidden
                          strokeWidth={1.5}
                          className="size-5"
                        />
                      </button>
                    }
                  />
                  <ConfirmDialog
                    trigger={
                      <button
                        type="button"
                        aria-label={`Remove ${name}`}
                        className={ICON_BUTTON}
                      >
                        <Trash2
                          aria-hidden
                          strokeWidth={1.5}
                          className="size-5"
                        />
                      </button>
                    }
                    title={`Remove ${name}?`}
                    text="It disappears from the website."
                    confirm="Remove"
                    destructive
                    onConfirm={async () => {
                      await change.mutateAsync({
                        kind: 'remove-item',
                        itemId: item.id,
                      });
                      notify('Removed from the album');
                    }}
                    errorMessage={galleryErrorMessage}
                  />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ItemPicture({
  item,
  album,
  children,
}: {
  item: AdminItem;
  album: string;
  children: ReactNode;
}) {
  return (
    <div className="relative aspect-4/3 bg-page">
      {item.type === 'IMAGE' ? (
        <Image
          src={item.url}
          alt={itemAlt(item, album)}
          fill
          sizes="(min-width: 80rem) 300px, (min-width: 40rem) 45vw, 90vw"
          className="object-contain"
        />
      ) : (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inverse-surface absolute inset-0 flex items-center justify-center gap-sm type-body font-medium"
        >
          <Play aria-hidden strokeWidth={1.5} className="size-5" />
          Watch the video
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
      {children}
    </div>
  );
}
