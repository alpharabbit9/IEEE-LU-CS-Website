import type { Metadata } from 'next';
import { adminSections, getDashboardAccess } from '@/features/dashboard/access';
import { DashboardDrawer } from '@/features/dashboard/components/dashboard-drawer';
import { DashboardSidebar } from '@/features/dashboard/components/dashboard-sidebar';
import { SITE_NAME } from '@/lib/site';
import { DashboardUnavailable } from '@/features/dashboard/components/dashboard-unavailable';

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: `%s · Dashboard · ${SITE_NAME}` },
  // next.config.ts also sends X-Robots-Tag for every /dashboard response (ADR 0007 §5).
  robots: { index: false, follow: false },
};

/**
 * The admin dashboard shell (plan.md Phase 05). Signed-out visitors go to /login and signed-in
 * non-admins get the 403 page, both inside `getDashboardAccess`. Each page calls it again.
 */
export default async function DashboardLayout({
  children,
}: LayoutProps<'/dashboard'>) {
  const access = await getDashboardAccess();
  if (access.status === 'unavailable') return <DashboardUnavailable />;

  const { permissions } = access.session;
  const sections = adminSections(access.session);
  return (
    <div className="page-container flex flex-col gap-lg py-xl lg:flex-row lg:py-2xl lg:items-start lg:gap-xl">
      <DashboardSidebar permissions={permissions} sections={sections} />
      <div className="flex min-w-0 flex-1 flex-col gap-lg">
        <DashboardDrawer permissions={permissions} sections={sections} />
        {children}
      </div>
    </div>
  );
}
