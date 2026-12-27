import { Inbox } from 'lucide-react';
import type { Metadata } from 'next';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { PendingApplications } from '@/features/applications/components/pending-applications';
import { APPLICATION_READ_PERMISSION } from '@/features/applications/permissions';
import { RecentActivity } from '@/features/audit/components/recent-activity';
import { AUDIT_READ_PERMISSION } from '@/features/audit/permissions';
import { adminSections, getDashboardAccess } from '@/features/dashboard/access';
import { PendingSubmissions } from '@/features/submissions/components/pending-submissions';
import { UpcomingEvents } from '@/features/events/components/admin/upcoming-events';
import { EVENT_READ_PERMISSION } from '@/features/events/permissions';
import {
  SUBMISSION_REVIEW_PERMISSION,
  SUBMISSION_SECTIONS,
} from '@/features/submissions/permissions';

export const metadata: Metadata = {
  title: 'Overview · Dashboard',
};

/**
 * Overview (ADM-02). Each widget arrives with the phase that owns its data and shows only to admins
 * whose permissions cover it (RD-11).
 */
export default async function DashboardOverviewPage() {
  const access = await getDashboardAccess();
  // The layout shows the "couldn't load" message in this case and renders no page.
  if (access.status !== 'granted') return null;

  const { member, permissions } = access.session;
  const canReadAudit = permissions.includes(AUDIT_READ_PERMISSION);
  const canReadApplications = permissions.includes(APPLICATION_READ_PERMISSION);
  const sections = adminSections(access.session);
  const canReviewSubmissions =
    permissions.includes(SUBMISSION_REVIEW_PERMISSION) &&
    (sections === null ||
      SUBMISSION_SECTIONS.some((one) => sections.includes(one)));
  const canReadEvents =
    permissions.includes(EVENT_READ_PERMISSION) &&
    (sections === null || sections.includes('EVENTS'));
  const hasNothing =
    !canReadAudit &&
    !canReadApplications &&
    !canReviewSubmissions &&
    !canReadEvents;
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="Overview">
        Signed in as {member.preferredName ?? member.fullName}.
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-lg empty:hidden lg:grid-cols-2">
        {canReadApplications && <PendingApplications />}
        {canReviewSubmissions && <PendingSubmissions />}
        {canReadEvents && <UpcomingEvents />}
      </div>
      {canReadAudit && <RecentActivity />}
      {hasNothing && (
        <EmptyList icon={Inbox}>There’s nothing to show here yet.</EmptyList>
      )}
    </div>
  );
}
