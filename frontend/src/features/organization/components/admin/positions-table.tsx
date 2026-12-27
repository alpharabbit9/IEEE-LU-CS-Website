'use client';

import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { TextLink } from '@/components/ui/text-link';
import { formatDay } from '@/lib/dates';
import type { AdminPosition, Organization } from '../../types';
import { EndDialog } from './end-dialog';
import { PositionDialog } from './position-dialog';

export function PositionsTable({
  label,
  positions,
  organization,
  isOfOneMember = false,
}: {
  label: string;
  positions: AdminPosition[];
  organization: Organization;
  /** Shows the session in place of the member. */
  isOfOneMember?: boolean;
}) {
  return (
    <Table label={label}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>
            {isOfOneMember ? 'Session' : 'Member'}
          </TableHeaderCell>
          <TableHeaderCell>Position</TableHeaderCell>
          <TableHeaderCell>From</TableHeaderCell>
          <TableHeaderCell>To</TableHeaderCell>
          <TableHeaderCell>
            <span className="sr-only">Actions</span>
          </TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {positions.map((position) => {
          const { id, member, title, team, session, startDate, endDate } =
            position;
          const subject = `${member.name}, ${title.name}`;
          return (
            <TableRow key={id}>
              <TableCell className="min-w-40">
                {isOfOneMember ? (
                  session.name
                ) : (
                  <TextLink href={`/dashboard/members/${member.id}`}>
                    {member.name}
                  </TextLink>
                )}
              </TableCell>
              <TableCell>
                <span className="flex min-w-36 flex-col">
                  <span className="font-medium text-primary">{title.name}</span>
                  {team && (
                    <span className="type-small text-secondary">
                      {team.name}
                    </span>
                  )}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDay(startDate)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {endDate ? formatDay(endDate) : 'Present'}
              </TableCell>
              <TableCell>
                <span className="flex justify-end gap-xs">
                  {!endDate && (
                    <EndDialog
                      path={`/positions/${id}/end`}
                      title={`End this position?`}
                      text={`${member.name} stays in the history as ${title.name}, ${session.name}.`}
                      confirm="End position"
                      earliest={startDate}
                      trigger={
                        <Button
                          variant="ghost"
                          aria-label={`End position: ${subject}`}
                        >
                          End
                        </Button>
                      }
                    />
                  )}
                  <PositionDialog
                    organization={organization}
                    position={position}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${subject}`}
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
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
