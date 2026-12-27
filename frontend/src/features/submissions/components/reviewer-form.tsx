'use client';

import { type ReactElement, type ReactNode, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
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
import { useNotify } from '@/components/ui/toast';
import { submissionErrorMessage } from '../error-messages';
import { showApiErrors } from '../form-errors';
import { type ContentPath, useEditContent } from '../hooks/use-content';

/** SUB-05: a reviewer corrects something, before or after it is public. The change is logged. */
export function ReviewerDialog({
  trigger,
  children,
}: {
  trigger: ReactElement;
  /** The form, given what closes the dialog. */
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-200">
        <DialogTitle>Edit the text</DialogTitle>
        <DialogDescription>
          For small corrections. Your name goes into the activity log.
        </DialogDescription>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

export function ReviewerForm<Values extends FieldValues>({
  path,
  id,
  title,
  form,
  toBody,
  onDone,
  children,
}: {
  path: ContentPath;
  id: string;
  title: string;
  form: UseFormReturn<Values>;
  toBody: (values: Values) => object;
  onDone: () => void;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const edit = useEditContent(path, id);
  const notify = useNotify();
  const { isSubmitting } = form.formState;
  const save = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await edit.mutateAsync(toBody(values));
    } catch (failure) {
      setError(submissionErrorMessage(failure));
      showApiErrors(failure, form);
      return;
    }
    notify('Changes saved', title);
    onDone();
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        return save(event);
      }}
      className="flex flex-col gap-md"
    >
      {children}
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save changes'}
        </Button>
      </DialogFooter>
    </form>
  );
}
