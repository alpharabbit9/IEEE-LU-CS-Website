'use client';

import { ListTree, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotify } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { SETTINGS_MESSAGES, settingsErrorMessage } from '../error-messages';
import {
  type NavigationChange,
  useAdminNavigation,
  useNavigationChange,
} from '../hooks/use-admin-navigation';
import type { NavigationLocation } from '../types';
import { NavItemDialog } from './nav-item-dialog';
import { NavItemRow } from './nav-item-row';

const WHERE: Record<NavigationLocation, string> = {
  HEADER: 'the header at the top of every page',
  FOOTER: 'the footer at the bottom of every page',
};

/** One menu (header or footer): its links, nested one level under group headings. */
export function MenuEditor({ location }: { location: NavigationLocation }) {
  const menu = useAdminNavigation(location);
  const change = useNavigationChange(location);
  const notify = useNotify();
  const [status, setStatus] = useState('');

  /** Dialogs report their own errors; quick actions (move, hide) report here. */
  const submit = async (next: NavigationChange, announce?: string) => {
    try {
      const result = await change.mutateAsync(next);
      if (announce) setStatus(announce);
      return result;
    } catch (error) {
      if (announce) notify('Not saved', settingsErrorMessage(error));
      throw error;
    }
  };

  const items = menu.data?.items ?? [];

  return (
    <div className="flex flex-col gap-md">
      <div className="flex flex-col items-start justify-between gap-md sm:flex-row sm:items-center">
        <p className="type-body text-secondary">
          These links appear in {WHERE[location]}.
        </p>
        <NavItemDialog
          groups={items}
          submit={submit}
          trigger={
            <Button>
              <Plus aria-hidden strokeWidth={1.5} className="size-5" />
              Add link
            </Button>
          }
        />
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>

      {menu.isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading the menu…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {menu.isError && (
        <Alert variant="error">{SETTINGS_MESSAGES.loadMenuFailed}</Alert>
      )}

      {menu.data && items.length === 0 && (
        <EmptyList icon={ListTree}>This menu has no links yet.</EmptyList>
      )}

      {items.length > 0 && (
        <ul className={cn(CARD, 'flex flex-col divide-y divide-border px-lg')}>
          {items.map((item) => (
            <li key={item.id}>
              <NavItemRow
                item={item}
                siblings={items}
                parentId={null}
                groups={items}
                busy={change.isPending}
                submit={submit}
              />
              {item.children.length > 0 && (
                <ul
                  aria-label={`Links inside “${item.label}”`}
                  className="mb-sm flex flex-col divide-y divide-border border-l-2 border-border pl-md"
                >
                  {item.children.map((child) => (
                    <li key={child.id}>
                      <NavItemRow
                        item={child}
                        siblings={item.children}
                        parentId={item.id}
                        groups={items}
                        busy={change.isPending}
                        submit={submit}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
