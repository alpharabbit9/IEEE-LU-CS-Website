'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactElement, useState } from 'react';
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
import { itemSchema, type ItemValues, toItemValues } from '../../schemas';
import type { AdminItem } from '../../types';

/** What a photo shows, what is written under it, and when it was taken. */
export function ItemDialog({
  item,
  trigger,
}: {
  item: AdminItem;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogTitle>
          {item.type === 'IMAGE' ? 'Photo details' : 'Video details'}
        </DialogTitle>
        <DialogDescription>
          The caption is shown to everyone. The description is read out to
          people who cannot see the picture.
        </DialogDescription>
        <ItemForm item={item} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ItemForm({ item, onDone }: { item: AdminItem; onDone: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeGallery();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: toItemValues(item),
  });
  const onSubmit = handleSubmit(async ({ altText, caption, takenAt }) => {
    setFormError(null);
    try {
      await change.mutateAsync({
        kind: 'item',
        itemId: item.id,
        body: {
          altText: altText || null,
          caption: caption || null,
          takenAt: takenAt || null,
        },
      });
      notify('Details saved');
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
        label="Description"
        hint="For example: Six students around a laptop."
        autoComplete="off"
        maxLength={300}
        error={errors.altText?.message}
        {...register('altText')}
      />
      <FormField
        label="Caption"
        autoComplete="off"
        maxLength={300}
        error={errors.caption?.message}
        {...register('caption')}
      />
      <FormField
        label="Taken on"
        type="date"
        error={errors.takenAt?.message}
        {...register('takenAt')}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save details'}
        </Button>
      </DialogFooter>
    </form>
  );
}
