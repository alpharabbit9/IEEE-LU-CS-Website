import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { getDashboardAccess } from '@/features/dashboard/access';
import { ReviewQueueView } from '@/features/submissions/components/review-queue-view';
import {
  ACHIEVEMENT_PUBLISH_PERMISSION,
  SUBMISSION_REVIEW_PERMISSION,
} from '@/features/submissions/permissions';

export const metadata: Metadata = {
  title: 'Submissions',
};

/** SUB-07. The API checks permission and section on every request. */
export default async function SubmissionsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  if (!permissions.includes(SUBMISSION_REVIEW_PERMISSION)) forbidden();
  return (
    <ReviewQueueView
      canRecord={permissions.includes(ACHIEVEMENT_PUBLISH_PERMISSION)}
    />
  );
}
