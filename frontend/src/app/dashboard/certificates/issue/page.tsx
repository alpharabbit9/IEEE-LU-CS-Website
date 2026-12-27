import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';

import { PageHeader } from '@/components/shared/page-header';
import { BackLink } from '@/components/ui/text-link';
import { BulkIssueWizard } from '@/features/certificates/components/admin/bulk-issue-wizard';
import { CERTIFICATE_ISSUE_PERMISSION } from '@/features/certificates/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Issue certificates',
};

/** CER-09. */
export default async function IssueCertificatesPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(CERTIFICATE_ISSUE_PERMISSION)) {
    forbidden();
  }
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col items-start gap-md">
        <BackLink href="/dashboard/certificates">All certificates</BackLink>
        <PageHeader title="Issue for an event" />
      </div>
      <BulkIssueWizard />
    </div>
  );
}
