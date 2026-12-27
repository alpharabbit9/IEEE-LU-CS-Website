'use client';

import {
  Archive,
  ArrowDown,
  ArrowUp,
  type LucideIcon,
  Pencil,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import type { PartnerChange } from '../hooks/use-partners';
import type { AdminPartner, PartnerGroup } from '../types';
import { PartnerConfirm } from './partner-confirm';
import { PartnerDialog } from './partner-dialog';

export interface PartnerRowActionsProps {
  group: PartnerGroup;
  partner: AdminPartner;
  /** Every row on screen, to know the partner's neighbours. */
  partners: AdminPartner[];
  /** Whether the rows are in display order, so moving one makes sense. */
  canMove: boolean;
  busy: boolean;
  /** `done` is announced once the change is saved. */
  onChange: (change: PartnerChange, done: string) => void;
}

export function PartnerRowActions({
  group,
  partner,
  partners,
  canMove,
  busy,
  onChange,
}: PartnerRowActionsProps) {
  const { name, id } = partner;

  if (partner.deletedAt) {
    return (
      <Button
        variant="secondary"
        disabled={busy}
        aria-label={`Restore ${name}`}
        onClick={() => onChange({ kind: 'restore', id }, `${name} is back.`)}
      >
        <Undo2 aria-hidden strokeWidth={1.5} className="size-5" />
        Restore
      </Button>
    );
  }

  const move = (direction: 'up' | 'down') =>
    onChange({ kind: 'move', id, direction }, `${name} moved ${direction}.`);
  // The website lists each type, and current and past partners, apart; so does the order.
  const peers = partners.filter(
    (other) => other.type === partner.type && other.isPast === partner.isPast,
  );
  const position = peers.indexOf(partner);

  return (
    <>
      {canMove && (
        <>
          <IconButton
            icon={ArrowUp}
            label={`Move ${name} up`}
            disabled={busy || position === 0}
            onClick={() => move('up')}
          />
          <IconButton
            icon={ArrowDown}
            label={`Move ${name} down`}
            disabled={busy || position === peers.length - 1}
            onClick={() => move('down')}
          />
        </>
      )}
      <PartnerDialog
        group={group}
        partner={partner}
        trigger={<IconButton icon={Pencil} label={`Edit ${name}`} />}
      />
      {!partner.isPast && (
        <PartnerConfirm
          kind="archive"
          partner={partner}
          group={group}
          trigger={
            <IconButton
              icon={Archive}
              label={`End the partnership with ${name}`}
            />
          }
        />
      )}
      <PartnerConfirm
        kind="remove"
        partner={partner}
        group={group}
        trigger={<IconButton icon={Trash2} label={`Remove ${name}`} />}
      />
    </>
  );
}

function IconButton({
  icon: Icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & ComponentProps<typeof Button>) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon aria-hidden strokeWidth={1.5} className="size-5" />
    </Button>
  );
}
