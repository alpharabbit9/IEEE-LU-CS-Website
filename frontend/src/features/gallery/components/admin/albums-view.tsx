'use client';

import { Images } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useNotify } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { galleryErrorMessage } from '../../error-messages';
import { countText } from '../../gallery-text';
import {
  type AlbumsQuery,
  useAlbums,
  useChangeGallery,
} from '../../hooks/use-gallery';
import type { AdminAlbumRow } from '../../types';
import { NewAlbumDialog } from './new-album-dialog';

/** `/dashboard/gallery` (GAL-05, ADM-03). */
export function AlbumsView() {
  const [query, setQuery] = useState<AlbumsQuery>({
    search: '',
    year: '',
    removed: false,
    page: 1,
  });
  const search = useDebouncedValue(query.search);
  const { data, isPending, isError } = useAlbums({ ...query, search });
  const change = (next: Partial<AlbumsQuery>) =>
    setQuery((current) => ({ ...current, page: 1, ...next }));
  const thisYear = new Date().getFullYear();

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="Gallery" action={<NewAlbumDialog />}>
        Albums with photos or videos appear on the public{' '}
        <TextLink href="/gallery">gallery page</TextLink>.
      </PageHeader>
      <div
        role="search"
        aria-label="Filter albums"
        className={cn(CARD, 'grid gap-md p-md sm:grid-cols-3')}
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="albums-search">Title</Label>
          <Input
            id="albums-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={query.search}
            onChange={({ target }) => change({ search: target.value })}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="albums-year">Year</Label>
          <NativeSelect
            id="albums-year"
            value={query.year}
            onChange={({ target }) => change({ year: target.value })}
          >
            <option value="">Any year</option>
            {Array.from({ length: 12 }, (_, back) => thisYear - back).map(
              (year) => (
                <option key={year}>{year}</option>
              ),
            )}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="albums-view">Show</Label>
          <NativeSelect
            id="albums-view"
            value={query.removed ? 'removed' : 'current'}
            onChange={({ target }) =>
              change({ removed: target.value === 'removed' })
            }
          >
            <option value="current">Current albums</option>
            <option value="removed">Removed albums</option>
          </NativeSelect>
        </div>
      </div>
      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading albums…
          </span>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the albums. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={Images}>
          {search || query.year || query.removed
            ? 'No albums match these filters.'
            : 'No albums yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <AlbumsTable albums={data.items} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="albums"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
    </div>
  );
}

function AlbumsTable({ albums }: { albums: AdminAlbumRow[] }) {
  return (
    <Table label="Albums">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Album</TableHeaderCell>
          <TableHeaderCell>Year</TableHeaderCell>
          <TableHeaderCell>Event</TableHeaderCell>
          <TableHeaderCell>On the website</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {albums.map((album) => (
          <TableRow key={album.id}>
            <TableCell>
              <div className="flex min-w-64 items-center gap-md">
                <span className="relative flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-page">
                  {album.coverUrl ? (
                    <Image
                      src={album.coverUrl}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <Images
                      aria-hidden
                      strokeWidth={1.5}
                      className="size-5 text-muted"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  {album.deletedAt ? (
                    <span className="type-body text-primary">
                      {album.title}
                    </span>
                  ) : (
                    <TextLink href={`/dashboard/gallery/${album.id}`}>
                      {album.title}
                    </TextLink>
                  )}
                  <span className="type-small text-muted">
                    {countText(album.itemCount)}
                  </span>
                </span>
              </div>
            </TableCell>
            <TableCell className="tabular-nums">{album.year}</TableCell>
            <TableCell>{album.eventTitle ?? '–'}</TableCell>
            <TableCell>
              {album.deletedAt ? (
                <RestoreAlbum album={album} />
              ) : album.itemCount > 0 ? (
                <Badge variant="success">Visible</Badge>
              ) : (
                <Badge variant="warning">Empty</Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RestoreAlbum({ album }: { album: AdminAlbumRow }) {
  const change = useChangeGallery();
  const notify = useNotify();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-xs">
      <Button
        variant="secondary"
        loading={change.isPending}
        aria-label={`Restore ${album.title}`}
        onClick={async () => {
          setError(null);
          try {
            await change.mutateAsync({ kind: 'restore', id: album.id });
            notify('Album restored', album.title);
          } catch (caught) {
            setError(galleryErrorMessage(caught));
          }
        }}
      >
        Restore
      </Button>
      <span role="alert" className="type-small text-danger-500 empty:hidden">
        {error}
      </span>
    </div>
  );
}
