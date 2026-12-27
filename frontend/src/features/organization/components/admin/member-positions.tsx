'use client';

import { CARD } from '@/components/ui/card';

import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { useOrganization, usePositions } from '../../hooks/use-committee';
import { PositionsTable } from './positions-table';

/** Every position of one member, on their record in the dashboard (MEM-18). */
export function MemberPositions({ memberId }: { memberId: string }) {
  const { data: organization } = useOrganization();
  const { data: positions } = usePositions({ memberId });
  if (!organization || !positions) return null;
  return (
    <section className={cn(CARD, 'flex flex-col gap-md p-lg')}>
      <div className="flex flex-wrap items-baseline justify-between gap-md">
        <h2 className="type-h3 text-primary">Positions</h2>
        <TextLink href="/dashboard/committee">Executive Committee</TextLink>
      </div>
      {positions.items.length === 0 ? (
        <p className="type-body text-muted">No positions recorded.</p>
      ) : (
        <PositionsTable
          label="Positions of this member"
          positions={positions.items}
          organization={organization}
          isOfOneMember
        />
      )}
    </section>
  );
}
