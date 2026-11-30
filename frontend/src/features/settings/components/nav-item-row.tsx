'use client';

import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { NavigationChange } from '../hooks/use-admin-navigation';
import type { AdminNavItem } from '../types';
import { DeleteNavItemDialog } from './delete-nav-item-dialog';
import { NavItemDialog } from './nav-item-dialog';

interface NavItemRowProps {
  item: AdminNavItem;
  /** The item's own level, in order, to compute up/down moves. */
  siblings: AdminNavItem[];
  parentId: string | null;
  groups: AdminNavItem[];
  busy: boolean;
  submit: (change: NavigationChange, announce?: string) => Promise<unknown>;
}

const ICON = 'size-5';

/**
 * One link with its controls. Order changes use Move up / Move down buttons rather than dragging,
 * so they work with a keyboard and a screen reader alike (plan.md Phase 09).
 */
export function NavItemRow({
  item,
  siblings,
  parentId,
  groups,
  busy,
  submit,
}: NavItemRowProps) {
  const index = siblings.findIndex((sibling) => sibling.id === item.id);
  const move = (offset: -1 | 1) => {
    const ids = siblings.map((sibling) => sibling.id);
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    return submit(
      { kind: 'reorder', parentId, orderedIds: ids },
      `“${item.label}” moved ${offset < 0 ? 'up' : 'down'}.`,
    ).catch(() => undefined);
  };
  const toggle = () =>
    submit(
      { kind: 'update', id: item.id, body: { isVisible: !item.isVisible } },
      `“${item.label}” is now ${item.isVisible ? 'hidden' : 'shown'}.`,
    ).catch(() => undefined);

  return (
    <div className="flex flex-col gap-sm py-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-xs">
        <div className="flex flex-wrap items-center gap-sm">
          <span className="type-body font-medium text-primary">
            {item.label}
          </span>
          {!item.isVisible && <Badge>Hidden</Badge>}
          {item.requiredPermission && (
            <Badge>Only for admins with access</Badge>
          )}
        </div>
        <span className="type-small break-all text-muted">
          {item.url ?? 'Group heading, no link'}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-xs">
        <Button
          variant="ghost"
          className="px-sm"
          aria-label={`Move “${item.label}” up`}
          disabled={busy || index === 0}
          onClick={() => move(-1)}
        >
          <ArrowUp aria-hidden strokeWidth={1.5} className={ICON} />
        </Button>
        <Button
          variant="ghost"
          className="px-sm"
          aria-label={`Move “${item.label}” down`}
          disabled={busy || index === siblings.length - 1}
          onClick={() => move(1)}
        >
          <ArrowDown aria-hidden strokeWidth={1.5} className={ICON} />
        </Button>
        <Button
          variant="ghost"
          className="px-sm"
          aria-label={`${item.isVisible ? 'Hide' : 'Show'} “${item.label}”`}
          disabled={busy}
          onClick={toggle}
        >
          {item.isVisible ? (
            <EyeOff aria-hidden strokeWidth={1.5} className={ICON} />
          ) : (
            <Eye aria-hidden strokeWidth={1.5} className={ICON} />
          )}
        </Button>
        <NavItemDialog
          item={item}
          groups={groups}
          submit={submit}
          trigger={
            <Button
              variant="ghost"
              className="px-sm"
              aria-label={`Edit “${item.label}”`}
            >
              <Pencil aria-hidden strokeWidth={1.5} className={ICON} />
            </Button>
          }
        />
        <DeleteNavItemDialog item={item} submit={submit} />
      </div>
    </div>
  );
}
