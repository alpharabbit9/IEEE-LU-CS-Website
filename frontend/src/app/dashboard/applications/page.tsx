import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { ApplicationsView } from '@/features/applications/components/applications-view';
import {
  APPLICATION_READ_PERMISSION,
  APPLICATION_REVIEW_PERMISSION,
} from '@/features/applications/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Applications',
};

/** APP-02..05. The API checks the permissions on every request; this keeps the page out of reach. */
export default async function ApplicationsPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  const { permissions } = access.session;
  if (!permissions.includes(APPLICATION_READ_PERMISSION)) forbidden();

  return (
    <ApplicationsView
      canReview={permissions.includes(APPLICATION_REVIEW_PERMISSION)}
    />
  );
}
