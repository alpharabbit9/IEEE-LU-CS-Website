'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Video } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { galleryErrorMessage } from '../../error-messages';
import { useChangeGallery } from '../../hooks/use-gallery';
import { videoSchema, type VideoValues } from '../../schemas';

/** GAL-02: videos stay on YouTube or Vimeo; the album shows their player. */
export function AddVideo({ albumId }: { albumId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="secondary" />}>
        <Video aria-hidden strokeWidth={1.5} className="size-5" />
        Add a video
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Add a video</DialogTitle>
        <DialogDescription>
          Upload it to YouTube or Vimeo first, then paste its address here.
        </DialogDescription>
        <VideoForm albumId={albumId} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function VideoForm({
  albumId,
  onDone,
}: {
  albumId: string;
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeGallery();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VideoValues>({
    resolver: zodResolver(videoSchema),
    defaultValues: { url: '', caption: '' },
  });
  const onSubmit = handleSubmit(async ({ url, caption }) => {
    setFormError(null);
    try {
      await change.mutateAsync({
        kind: 'video',
        id: albumId,
        body: { url, caption: caption || null },
      });
      notify('Video added');
      onDone();
    } catch (error) {
      setFormError(galleryErrorMessage(error));
    }
  });
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <FormField
        label="Video address"
        type="url"
        placeholder="https://"
        autoComplete="off"
        aria-required
        error={errors.url?.message}
        {...register('url')}
      />
      <FormField
        label="Caption"
        autoComplete="off"
        maxLength={300}
        error={errors.caption?.message}
        {...register('caption')}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Adding…' : 'Add video'}
        </Button>
      </DialogFooter>
    </form>
  );
}
