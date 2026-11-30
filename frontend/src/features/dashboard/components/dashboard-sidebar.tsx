import { DashboardNav } from './dashboard-nav';

/** The desktop sidebar (1024px and up). Smaller screens use `DashboardDrawer` instead. */
export function DashboardSidebar({
  permissions,
}: {
  permissions: readonly string[];
}) {
  return (
    <nav aria-label="Dashboard" className="hidden w-56 shrink-0 lg:block">
      <div className="sticky top-lg rounded-md border border-border bg-surface-card p-sm shadow-sm">
        <DashboardNav permissions={permissions} />
      </div>
    </nav>
  );
}
