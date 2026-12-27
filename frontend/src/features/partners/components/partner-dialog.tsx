'use client';

import { type ReactElement, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { GROUPS } from '../partner-text';
import type { AdminPartner, PartnerGroup } from '../types';
import { PartnerForm } from './partner-form';

interface PartnerDialogProps {
  group: PartnerGroup;
  /** The trigger button, rendered by the caller. */
  trigger: ReactElement;
  /** Present when editing. */
  partner?: AdminPartner;
}

/** Add or edit a partner, logo included (SPO-01). */
export function PartnerDialog({ group, trigger, partner }: PartnerDialogProps) {
  const [open, setOpen] = useState(false);
  const { one, title } = GROUPS[group];
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>
          {partner ? `Edit “${partner.name}”` : `Add a ${one}`}
        </DialogTitle>
        <DialogDescription>
          Shown on the public {title} page as soon as it is saved.
        </DialogDescription>
        {/* Mounted per opening, so every opening starts from the saved values. */}
        <PartnerForm
          group={group}
          partner={partner}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
