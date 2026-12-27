'use client';

import { Plus, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { buttonClassName } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useMembers } from '../../hooks/use-members';
import type { AdminMemberRow, MemberQuery } from '../../types';
import { MemberAvatar } from '../member-avatar';
import { MemberStatusBadge } from '../member-status-badge';
import { MembersToolbar } from './members-toolbar';

const START: MemberQuery = {
  search: '',
  status: '',
  department: '',
  batch: '',
  view: 'live',
  sort: 'name_asc',
  page: 1,
};

/** `/dashboard/members` (ADM-01, ADM-03). */
export function MembersView({ canManage }: { canManage: boolean }) {
  const [query, setQuery] = useState(START);
  const search = useDebouncedValue(query.search);
  const { data, isPending, isError } = useMembers({ ...query, search });
  const change = (next: Partial<MemberQuery>) =>
    setQuery((current) => ({ ...current, page: 1, ...next }));
  const filtered = Boolean(
    search || query.status || query.department || query.batch,
  );

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        title="Members"
        action={
          canManage && (
            <Link
              href="/dashboard/members/new"
              className={buttonClassName('primary', 'shrink-0')}
            >
              <Plus aria-hidden strokeWidth={1.5} className="size-5" />
              Add a member
            </Link>
          )
        }
      >
        Everyone on record. Active members appear in the public{' '}
        <TextLink href="/members">directory</TextLink>.
      </PageHeader>

      <MembersToolbar query={query} onChange={change} />

      {isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading members…
          </span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load the members. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={Users}>
          {filtered
            ? 'No members match these filters.'
            : query.view === 'removed'
              ? 'No removed members.'
              : 'No members yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <MembersTable members={data.items} />
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            noun="members"
            onPageChange={(page) => change({ page })}
          />
        </>
      )}
    </div>
  );
}

function MembersTable({ members }: { members: AdminMemberRow[] }) {
  return (
    <Table label="Members">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Name</TableHeaderCell>
          <TableHeaderCell>Department</TableHeaderCell>
          <TableHeaderCell>Batch</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Can sign in</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.id}>
            <TableCell>
              <div className="flex min-w-56 items-center gap-md">
                <MemberAvatar
                  name={member.fullName}
                  photoUrl={member.photoUrl}
                  sizes="40px"
                  className="size-10 rounded-pill type-small font-medium"
                />
                <div className="flex min-w-0 flex-col">
                  <TextLink href={`/dashboard/members/${member.id}`}>
                    {member.fullName}
                  </TextLink>
                  {member.email && (
                    <span className="truncate text-muted">{member.email}</span>
                  )}
                </div>
              </div>
            </TableCell>
            <TableCell>{member.department ?? 'Not set'}</TableCell>
            <TableCell>{member.batch ?? 'Not set'}</TableCell>
            <TableCell>
              <MemberStatusBadge status={member.membershipStatus} />
            </TableCell>
            <TableCell>{member.hasAccount ? 'Yes' : 'No'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
