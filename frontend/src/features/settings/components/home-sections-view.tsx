'use client';

import { type FormEvent, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { TextLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { settingsErrorMessage } from '../error-messages';
import {
  useHomeSections,
  useSaveHomeSections,
} from '../hooks/use-home-sections';
import type { AdminHomeSections, HomeSectionKey } from '../types';

/** The API still knows these sections, but Home no longer has them. */
const GONE: HomeSectionKey[] = ['PROJECTS', 'ACHIEVEMENTS', 'POSTS'];

/** `/dashboard/settings/home` (ADM-07). Shaping only: the API decides. */
export function HomeSectionsView() {
  const { data, isPending, isError } = useHomeSections();
  return (
    <ToastProvider>
      <div className="flex flex-col gap-lg">
        <PageHeader title="Home page">
          Choose what the <TextLink href="/">Home page</TextLink> shows, in this
          order. A section with nothing in it stays away by itself. The opening,
          the advisors and the last call to join are always there.
        </PageHeader>
        {isPending && (
          <div>
            <span className="sr-only" role="status">
              Loading the sections…
            </span>
            <Skeleton className="h-96 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load the sections. Try again in a moment.
          </Alert>
        )}
        {data && <HomeSectionsForm sections={data.sections} />}
      </div>
    </ToastProvider>
  );
}

function HomeSectionsForm({ sections }: AdminHomeSections) {
  const [rows, setRows] = useState(sections);
  const [formError, setFormError] = useState<string | null>(null);
  const save = useSaveHomeSections();
  const notify = useNotify();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    try {
      const saved = await save.mutateAsync(
        rows.filter(({ isVisible }) => !isVisible).map(({ key }) => key),
      );
      setRows(saved.sections);
      notify('Home page saved');
    } catch (error) {
      setFormError(settingsErrorMessage(error));
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-lg">
      <div aria-live="polite" className="empty:hidden">
        {formError && <Alert variant="error">{formError}</Alert>}
      </div>
      <ol
        className={cn(
          CARD,
          'flex max-w-160 flex-col divide-y divide-border px-lg',
        )}
      >
        {rows
          .filter(({ key }) => !GONE.includes(key))
          .map(({ key, label, isVisible }, index) => {
            const id = `section-${key.toLowerCase()}`;
            return (
              <li key={key} className="flex min-h-14 items-center gap-md py-sm">
                <span
                  aria-hidden
                  className="w-6 type-small text-muted tabular-nums"
                >
                  {index + 1}
                </span>
                <Label htmlFor={id} className="flex-1">
                  {label}
                </Label>
                <Switch
                  id={id}
                  checked={isVisible}
                  onCheckedChange={(next) =>
                    setRows((current) =>
                      current.map((row) =>
                        row.key === key ? { ...row, isVisible: next } : row,
                      ),
                    )
                  }
                />
              </li>
            );
          })}
      </ol>
      <Button type="submit" loading={save.isPending} className="self-start">
        {save.isPending ? 'Saving…' : 'Save Home page'}
      </Button>
    </form>
  );
}
