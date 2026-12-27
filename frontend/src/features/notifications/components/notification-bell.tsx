'use client';

import { Popover } from '@base-ui/react/popover';
import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonClassName, GHOST_ON_INVERSE } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useMarkRead, useNotifications } from '../hooks/use-notifications';

/** Messages about the member's own submissions (SUB-04), in the header beside the Profile menu. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data, isError } = useNotifications();
  const markRead = useMarkRead();
  const unread = data?.unreadCount ?? 0;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
        }
        className={buttonClassName(
          'ghost',
          cn(GHOST_ON_INVERSE, 'relative'),
          'icon',
        )}
      >
        <Bell aria-hidden strokeWidth={1.5} className="size-5" />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-pill bg-primary-500 px-1 type-caption text-on-primary tabular-nums"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="z-50"
        >
          <Popover.Popup className="flex max-h-[70vh] w-88 max-w-[calc(100vw-2rem)] flex-col rounded-md border border-border bg-surface-card text-primary shadow-md transition-opacity duration-fast data-ending-style:opacity-0 data-starting-style:opacity-0">
            <div className="flex items-center justify-between gap-md border-b border-border px-md py-sm">
              <Popover.Title className="type-h4">Notifications</Popover.Title>
              {unread > 0 && (
                <button
                  type="button"
                  disabled={markRead.isPending}
                  onClick={() => markRead.mutate(undefined)}
                  className="rounded-sm py-xs type-small font-medium underline decoration-primary-500 underline-offset-4 disabled:opacity-40"
                >
                  Mark all as read
                </button>
              )}
            </div>
            <div className="overflow-y-auto overscroll-contain">
              {!data && !isError && <Skeleton className="m-md h-16" />}
              {isError && !data && (
                <p className="p-md type-small text-danger-500">
                  Your notifications could not be loaded.
                </p>
              )}
              {data?.items.length === 0 && (
                <p className="px-md py-xl text-center type-body text-muted">
                  Nothing new.
                </p>
              )}
              <ul>
                {data?.items.map((one) => (
                  <li
                    key={one.id}
                    className="border-b border-border last:border-0"
                  >
                    <Link
                      href="/me/submissions"
                      onClick={() => {
                        if (!one.isRead) markRead.mutate(one.id);
                        setOpen(false);
                      }}
                      className="flex gap-sm px-md py-sm hover:bg-page"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'mt-sm size-2 shrink-0 rounded-pill',
                          one.isRead ? 'bg-transparent' : 'bg-primary-500',
                        )}
                      />
                      <span className="flex min-w-0 flex-col gap-xs">
                        <span className="type-body font-medium">
                          {!one.isRead && (
                            <span className="sr-only">Unread: </span>
                          )}
                          {one.title}
                        </span>
                        <span className="type-small break-words text-secondary">
                          {one.message}
                        </span>
                        <time
                          dateTime={one.createdAt}
                          className="type-caption text-muted tabular-nums"
                        >
                          {formatWhen(one.createdAt)}
                        </time>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
