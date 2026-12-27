'use client';

import { Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { GROUPS, periodText, siteName, TYPE_LABELS } from '../partner-text';
import type { AdminPartner } from '../types';
import { PartnerLogo } from './partner-logo';
import {
  PartnerRowActions,
  type PartnerRowActionsProps,
} from './partner-row-actions';

/** ADM-03. The type column shows only where a section holds more than one type. */
export function PartnersTable(props: Omit<PartnerRowActionsProps, 'partner'>) {
  const { title, types } = GROUPS[props.group];
  const showType = types.length > 1;
  return (
    <Table label={title}>
      <TableHead>
        <tr>
          <TableHeaderCell>Name</TableHeaderCell>
          {showType && <TableHeaderCell>Type</TableHeaderCell>}
          <TableHeaderCell>Period</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>
            <span className="sr-only">Actions</span>
          </TableHeaderCell>
        </tr>
      </TableHead>
      <TableBody>
        {props.partners.map((partner) => (
          <TableRow key={partner.id}>
            <TableCell>
              <div className="flex min-w-56 items-center gap-md">
                <PartnerLogo
                  name={partner.name}
                  logoUrl={partner.logoUrl}
                  sizes="64px"
                  className="h-10 w-16 shrink-0"
                  wordmarkClassName="type-caption"
                />
                <div className="flex min-w-0 flex-col">
                  <span className="type-body font-medium">{partner.name}</span>
                  {partner.website && (
                    <span className="text-muted">
                      {siteName(partner.website)}
                    </span>
                  )}
                </div>
              </div>
            </TableCell>
            {showType && <TableCell>{TYPE_LABELS[partner.type]}</TableCell>}
            <TableCell className="whitespace-nowrap">
              {periodText(partner.startDate, partner.endDate) ?? 'Not set'}
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-xs">
                <StatusBadge partner={partner} />
                {partner.isFeatured && (
                  <Badge variant="accent">
                    <Star aria-hidden strokeWidth={1.5} className="size-3" />
                    Featured
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-xs">
                <PartnerRowActions {...props} partner={partner} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StatusBadge({ partner }: { partner: AdminPartner }) {
  if (partner.deletedAt) return <Badge>Removed</Badge>;
  if (partner.isPast) return <Badge>Past</Badge>;
  return <Badge variant="success">Current</Badge>;
}
