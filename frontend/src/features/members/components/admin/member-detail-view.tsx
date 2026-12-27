'use client';

import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BackLink, TextLink } from '@/components/ui/text-link';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { useMember } from '../../hooks/use-members';
import { placeText, STATUS_LABELS } from '../../member-text';
import type { AdminMember } from '../../types';
import { MemberAvatar } from '../member-avatar';
import { MemberStatusBadge } from '../member-status-badge';
import { MemberForm } from './member-form';
import { RemoveMember } from './remove-member';
import { StatusDialog } from './status-dialog';

interface Rights {
  canUpdate: boolean;
  canManage: boolean;
  /** What other sections add to the record, such as positions. */
  children?: ReactNode;
}

/** `/dashboard/members/[id]`: the whole record, its actions and its status history. */
export function MemberDetailView({ id, ...rights }: { id: string } & Rights) {
  const { data, isPending, isError } = useMember(id);
  return (
    <ToastProvider>
      <div className="flex max-w-224 flex-col gap-lg">
        <BackLink href="/dashboard/members">All members</BackLink>
        {isPending && (
          <div className="flex flex-col gap-md">
            <span className="sr-only" role="status">
              Loading the member…
            </span>
            <Skeleton className="h-20 w-2/3" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="error">
            We could not load this member. The record may not exist.
          </Alert>
        )}
        {data && <Record member={data} {...rights} />}
      </div>
    </ToastProvider>
  );
}

function Record({
  member,
  canUpdate,
  canManage,
  children,
}: { member: AdminMember } & Rights) {
  const notify = useNotify();
  const { fullName, membershipStatus, deletedAt, slug } = member;
  const isPublic =
    !deletedAt && ['ACTIVE', 'ALUMNI'].includes(membershipStatus);
  return (
    <>
      <div className="flex flex-col gap-md sm:flex-row sm:items-center">
        <MemberAvatar
          name={fullName}
          photoUrl={member.photoUrl}
          sizes="80px"
          className="size-20 rounded-md type-h2"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-xs">
          <h1 className="type-h1 break-words text-primary">{fullName}</h1>
          <div className="flex flex-wrap items-center gap-sm type-small text-secondary">
            <MemberStatusBadge status={membershipStatus} />
            <span>{placeText(member.department, member.batch)}</span>
            {isPublic && (
              <TextLink href={`/members/${slug}`}>View public page</TextLink>
            )}
          </div>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-sm">
            {!deletedAt && <StatusDialog member={member} />}
            <RemoveMember member={member} />
          </div>
        )}
      </div>

      {deletedAt && (
        <p className="rounded-md border border-border bg-surface-card p-md type-body text-secondary">
          Removed on {formatWhen(deletedAt)}. Restore the record to edit it.
        </p>
      )}
      {canUpdate && !deletedAt && (
        <MemberForm
          member={member}
          onSaved={() => notify('Changes saved', fullName)}
        />
      )}

      {children}

      <section className={cn(CARD, 'flex flex-col gap-md p-lg')}>
        <h2 className="type-h3 text-primary">Status history</h2>
        {member.statusHistory.length === 0 ? (
          <p className="type-body text-muted">No changes recorded.</p>
        ) : (
          <ol className="flex flex-col gap-md">
            {member.statusHistory.map((change) => (
              <li
                key={change.changedAt}
                className="flex flex-col gap-xs border-t border-border pt-md first:border-0 first:pt-0"
              >
                <span className="type-body text-primary">
                  {change.from
                    ? `${STATUS_LABELS[change.from]} → ${STATUS_LABELS[change.to]}`
                    : `Added as ${STATUS_LABELS[change.to]}`}
                </span>
                <span className="type-small text-muted">
                  {change.changedBy ?? 'Unknown account'},{' '}
                  {formatWhen(change.changedAt)}
                </span>
                {change.reason && (
                  <span className="type-small break-words text-secondary">
                    {change.reason}
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
