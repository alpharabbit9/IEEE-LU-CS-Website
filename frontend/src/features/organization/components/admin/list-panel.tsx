'use client';

import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { committeeErrorMessage } from '../../error-messages';
import { useChangeCommittee } from '../../hooks/use-committee';
import type { ListItem } from '../../types';
import { ListItemDialog, type OrganizationList } from './list-item-dialog';

const INTRO: Record<OrganizationList, string> = {
  'position-titles':
    'In the order of the team page. Titles of the same row stand side by side.',
  teams: 'A position can belong to a team, for example Media.',
};

/** Position titles or teams: name, order, and whether new positions can use them (MEM-16). */
export function ListPanel({
  list,
  items,
}: {
  list: OrganizationList;
  items: ListItem[];
}) {
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <p className="max-w-[65ch] type-body text-secondary">{INTRO[list]}</p>
        <ListItemDialog
          list={list}
          trigger={
            <Button>
              <Plus aria-hidden strokeWidth={1.5} className="size-5" />
              {list === 'teams' ? 'Add a team' : 'Add a title'}
            </Button>
          }
        />
      </div>
      <Items list={list} items={items} />
      <p className="type-small text-muted">
        One that is not in use stays in the history, but new positions cannot
        choose it.
      </p>
    </div>
  );
}

function Items({ list, items }: { list: OrganizationList; items: ListItem[] }) {
  const [error, setError] = useState<string | null>(null);
  const change = useChangeCommittee();
  const run = async (path: string, method: 'POST' | 'PATCH', body: object) => {
    setError(null);
    try {
      await change.mutateAsync({ path: `/${list}/${path}`, method, body });
    } catch (caught) {
      setError(committeeErrorMessage(caught));
    }
  };
  return (
    <>
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <ol className={cn(CARD, 'flex flex-col divide-y divide-border px-lg')}>
        {items.map((item, index) => {
          const { id, name, isActive, positionCount } = item;
          const about = [
            item.level && `Row ${item.level}`,
            positionCount === 1 ? '1 position' : `${positionCount} positions`,
            item.description,
          ].filter(Boolean);
          return (
            <li key={id} className="flex flex-wrap items-center gap-md py-md">
              <span className="flex min-w-40 flex-1 flex-col">
                <span className="flex flex-wrap items-center gap-sm type-body font-medium text-primary">
                  {name}
                  {!isActive && <Badge>Not in use</Badge>}
                </span>
                <span className="type-small text-secondary">
                  {about.join(' · ')}
                </span>
              </span>
              <label className="flex items-center gap-sm type-small text-secondary">
                <Switch
                  checked={isActive}
                  disabled={change.isPending}
                  onCheckedChange={(next) =>
                    run(id, 'PATCH', { name, isActive: next })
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
                  onClick={() => run(`${id}/move`, 'POST', { direction: 'up' })}
                >
                  <ArrowUp aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${name} down`}
                  disabled={change.isPending || index === items.length - 1}
                  onClick={() =>
                    run(`${id}/move`, 'POST', { direction: 'down' })
                  }
                >
                  <ArrowDown aria-hidden strokeWidth={1.5} className="size-5" />
                </Button>
                <ListItemDialog
                  list={list}
                  item={item}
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
                {positionCount === 0 && (
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${name}`}
                      >
                        <Trash2
                          aria-hidden
                          strokeWidth={1.5}
                          className="size-5"
                        />
                      </Button>
                    }
                    title={`Delete ${name}?`}
                    text="No position uses it, so nothing else changes."
                    confirm="Delete"
                    destructive
                    errorMessage={committeeErrorMessage}
                    onConfirm={async () => {
                      await change.mutateAsync({
                        path: `/${list}/${id}`,
                        method: 'DELETE',
                      });
                    }}
                  />
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
