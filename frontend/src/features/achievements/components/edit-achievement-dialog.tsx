'use client';

import { type ReactElement, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useNotify } from '@/components/ui/toast';
import { useEditAchievement } from '@/features/submissions/hooks/use-review-queue';
import type { AchievementRecord } from '../types';
import { AdminAchievementForm } from './admin-achievement-form';

/** SUB-05: a reviewer corrects the text, before or after it is public. The change is logged. */
export function EditAchievementDialog({
  achievement,
  trigger,
}: {
  achievement: AchievementRecord;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const edit = useEditAchievement(achievement.id);
  const notify = useNotify();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>Edit the text</DialogTitle>
        <DialogDescription>
          For small corrections. Your name goes into the activity log.
        </DialogDescription>
        <AdminAchievementForm
          achievement={achievement}
          memberId={achievement.memberId}
          confirm="Save changes"
          onSave={async (body) => {
            await edit.mutateAsync(body);
            notify('Achievement changed', achievement.title);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
