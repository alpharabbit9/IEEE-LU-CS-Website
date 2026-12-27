'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { AlbumForm } from './album-form';

export function NewAlbumDialog() {
  const router = useRouter();
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>
        <Plus aria-hidden strokeWidth={1.5} className="size-5" />
        Add an album
      </DialogTrigger>
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>Add an album</DialogTitle>
        <DialogDescription>
          Photos come next. Visitors see the album once it has one.
        </DialogDescription>
        <AlbumForm
          onSaved={({ id }) => router.push(`/dashboard/gallery/${id}`)}
        />
      </DialogContent>
    </Dialog>
  );
}
