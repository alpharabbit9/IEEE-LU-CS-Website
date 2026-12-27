'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ReactElement, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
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
import { FormField, TextareaField } from '@/components/ui/form';
import { useNotify } from '@/components/ui/toast';
import { committeeErrorMessage } from '../../error-messages';
import { useChangeCommittee } from '../../hooks/use-committee';
import type { ListItem } from '../../types';

export type OrganizationList = 'position-titles' | 'teams';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters.')
    .max(60, 'Use at most 60 characters.'),
  description: z.string().trim(),
  level: z.string().regex(/^[1-9]$/, 'Enter a number from 1 to 9.'),
});
type Values = z.infer<typeof schema>;

interface ListItemProps {
  list: OrganizationList;
  item?: ListItem;
}

export function ListItemDialog({
  trigger,
  ...props
}: ListItemProps & { trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const isTeam = props.list === 'teams';
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogTitle>
          {props.item
            ? `Edit “${props.item.name}”`
            : isTeam
              ? 'Add a team'
              : 'Add a position title'}
        </DialogTitle>
        <DialogDescription>
          {isTeam
            ? 'Members can be found by their team.'
            : 'It goes to the end of the list; move it to its place afterwards.'}
        </DialogDescription>
        <ItemForm {...props} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ItemForm({
  list,
  item,
  onDone,
}: ListItemProps & { onDone: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeCommittee();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: item?.name ?? '',
      description: item?.description ?? '',
      level: String(item?.level ?? 1),
    },
  });
  const onSubmit = handleSubmit(async ({ name, description, level }) => {
    setFormError(null);
    try {
      await change.mutateAsync({
        path: item ? `/${list}/${item.id}` : `/${list}`,
        method: item ? 'PATCH' : 'POST',
        body: {
          name,
          ...(list === 'teams'
            ? { description: description || null }
            : { level: Number(level) }),
        },
      });
    } catch (error) {
      setFormError(committeeErrorMessage(error));
      return;
    }
    notify(item ? 'Changes saved' : 'Added', name);
    onDone();
  });
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <FormField
        label="Name"
        autoComplete="off"
        maxLength={60}
        error={errors.name?.message}
        {...register('name')}
      />
      {list === 'teams' ? (
        <TextareaField
          label="Description (optional)"
          rows={2}
          maxLength={300}
          {...register('description')}
        />
      ) : (
        <FormField
          label="Row on the team page"
          inputMode="numeric"
          autoComplete="off"
          hint="1 is the top row."
          error={errors.level?.message}
          {...register('level')}
        />
      )}
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving…' : item ? 'Save changes' : 'Add'}
        </Button>
      </DialogFooter>
    </form>
  );
}
