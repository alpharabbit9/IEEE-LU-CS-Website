'use client';

import { type ReactElement, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useNotify } from '@/components/ui/toast';
import { MemberPicker } from '@/features/members/components/member-picker';
import type { MemberOption } from '@/features/members/types';
import {
  ACHIEVEMENT_MEMBERS,
  useRecordAchievement,
} from '@/features/submissions/hooks/use-review-queue';
import { AdminAchievementForm } from './admin-achievement-form';

/** An official achievement of a member, written down by an admin and public at once. */
export function RecordAchievementDialog({
  trigger,
}: {
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<MemberOption | null>(null);
  const record = useRecordAchievement();
  const notify = useNotify();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setMember(null);
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>Record an achievement</DialogTitle>
        <DialogDescription>
          For something the chapter knows to be true. It is public as soon as
          you save it.
        </DialogDescription>
        {member ? (
          <AdminAchievementForm
            memberId={member.id}
            confirm="Publish"
            onSave={async (body) => {
              await record.mutateAsync({ ...body, memberId: member.id });
              notify('Achievement published', member.fullName);
              setOpen(false);
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-sm rounded-sm bg-page px-md py-sm">
              <p className="type-body font-medium text-primary">
                {member.fullName}
              </p>
              <Button variant="ghost" onClick={() => setMember(null)}>
                Choose someone else
              </Button>
            </div>
          </AdminAchievementForm>
        ) : (
          // Tall enough for the list of names it opens.
          <div className="min-h-80">
            <MemberPicker
              source={ACHIEVEMENT_MEMBERS}
              label="Whose achievement is it?"
              hint="Type a part of the name."
              onPick={setMember}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
