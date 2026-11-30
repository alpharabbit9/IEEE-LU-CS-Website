import { Inbox } from 'lucide-react';
import type { Metadata } from 'next';
import { RecentActivity } from '@/features/audit/components/recent-activity';
import { AUDIT_READ_PERMISSION } from '@/features/audit/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Overview · Dashboard · IEEE CS LU SB Chapter',
};

/**
 * Overview (ADM-02). Each widget arrives with the phase that owns its data and shows only to admins
 * whose permissions cover it (RD-11); "Recent activity" is the first (Phase 07, `audit.read`).
 */
export default async function DashboardOverviewPage() {
  const access = await getDashboardAccess();
  // The layout shows the "couldn't load" message in this case and renders no page.
  if (access.status !== 'granted') return null;

  const { member, permissions } = access.session;
  const canReadAudit = permissions.includes(AUDIT_READ_PERMISSION);
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <h1 className="type-h1 text-primary">Overview</h1>
        <p className="type-body text-secondary">
          Signed in as {member.preferredName ?? member.fullName}.
        </p>
      </div>
      {canReadAudit ? (
        <RecentActivity />
      ) : (
        <div className="flex flex-col items-center gap-sm rounded-md border border-border bg-surface-card px-lg py-3xl text-center shadow-sm">
          <Inbox aria-hidden strokeWidth={1.5} className="size-8 text-muted" />
          <p className="type-body text-muted">
            There’s nothing to show here yet.
          </p>
        </div>
      )}
    </div>
  );
}
