'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react';
import { type ReactElement, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageHeader } from '@/components/shared/page-header';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

import { BackLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import { useChangeEvents, useEventCategories } from '../../hooks/use-events';
import { categorySchema, type CategoryValues } from '../../schemas';
import type { AdminCategory } from '../../types';

/** `/dashboard/events/categories` (EVT-03). */
export function CategoriesView() {
  const { data, isPending, isError } = useEventCategories();
  return (
    <ToastProvider>
      <div className="flex max-w-224 flex-col gap-lg">
        <BackLink href="/dashboard/events">All events</BackLink>
        <PageHeader
          title="Event categories"
          action={
            <CategoryDialog
              trigger={
                <Button className="shrink-0">
                  <Plus aria-hidden strokeWidth={1.5} className="size-5" />
                  Add a category
                </Button>
              }
            />
          }
        >
          In the order of the filters and of the strip on the Home page.
        </PageHeader>
        {isPending && <Skeleton className="h-64 w-full" />}
        {isError && (
          <Alert variant="error">
            We could not load the categories. Try again in a moment.
          </Alert>
        )}
        {data && <CategoryList categories={data} />}
      </div>
    </ToastProvider>
  );
}

function CategoryList({ categories }: { categories: AdminCategory[] }) {
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents();
  const run = async (
    path: string,
    method: 'POST' | 'PATCH',
    body: object,
  ): Promise<void> => {
    setError(null);
    try {
      await change.mutateAsync({ of: 'categories', path, method, body });
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };

  return (
    <>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <ol className={cn(CARD, 'flex flex-col divide-y divide-border px-lg')}>
        {categories.map((category, index) => {
          const { id, name, description, isActive, eventCount } = category;
          return (
            <li key={id} className="flex flex-wrap items-center gap-md py-md">
              <span className="flex min-w-40 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-sm type-body font-medium text-primary">
                  {name}
                  {!isActive && <Badge>Not in use</Badge>}
                </span>
                <span className="type-small text-secondary">
                  {eventCount === 1 ? '1 event' : `${eventCount} events`}
                  {description && ` · ${description}`}
                </span>
              </span>
              <label className="flex items-center gap-sm type-small text-secondary">
                <Switch
                  checked={isActive}
                  disabled={change.isPending}
                  onCheckedChange={(next) =>
                    run(`/${id}`, 'PATCH', { isActive: next })
                  }
                />
                In use
                <span className="sr-only">: {name}</span>
              </label>
              <span className="flex gap-xs">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${name} up`}
                  disabled={change.isPending || index === 0}
                  onClick={() =>
                    run(`/${id}/move`, 'POST', { direction: 'up' })
                  }
                >
                  <ArrowUp aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${name} down`}
                  disabled={change.isPending || index === categories.length - 1}
                  onClick={() =>
                    run(`/${id}/move`, 'POST', { direction: 'down' })
                  }
                >
                  <ArrowDown aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <CategoryDialog
                  category={category}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${name}`}
                    >
                      <Pencil
                        aria-hidden
                        strokeWidth={1.5}
                        className="size-5"
                      />
                    </Button>
                  }
                />
              </span>
            </li>
          );
        })}
      </ol>
      <p className="type-small text-muted">
        A category that is not in use stays on its past events, but new events
        cannot choose it.
      </p>
    </>
  );
}

function CategoryDialog({
  category,
  trigger,
}: {
  category?: AdminCategory;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogTitle>
          {category ? `Edit “${category.name}”` : 'Add a category'}
        </DialogTitle>
        <DialogDescription>
          Visitors can filter the events page by it.
        </DialogDescription>
        <CategoryForm category={category} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  category,
  onDone,
}: {
  category?: AdminCategory;
  onDone: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const change = useChangeEvents();
  const notify = useNotify();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? '',
      description: category?.description ?? '',
    },
  });

  const onSubmit = handleSubmit(async ({ name, description }) => {
    setFormError(null);
    try {
      await change.mutateAsync({
        of: 'categories',
        path: category ? `/${category.id}` : '',
        method: category ? 'PATCH' : 'POST',
        body: { name, description: description || null },
      });
      notify(category ? 'Changes saved' : 'Category added', name);
      onDone();
    } catch (error) {
      setFormError(eventErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-md">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <FormField
        label="Name"
        autoComplete="off"
        maxLength={60}
        error={errors.name?.message}
        {...register('name')}
      />
      <TextareaField
        label="Description"
        rows={2}
        maxLength={300}
        hint="Only for the team; not shown on the website."
        error={errors.description?.message}
        {...register('description')}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting
            ? 'Saving…'
            : category
              ? 'Save changes'
              : 'Add category'}
        </Button>
      </DialogFooter>
    </form>
  );
}
