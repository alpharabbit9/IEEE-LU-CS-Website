import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { DashboardNav } from './dashboard-nav';

/** The desktop sidebar (1024px and up). Smaller screens use `DashboardDrawer` instead. */
export function DashboardSidebar({
  permissions,
  sections,
}: {
  permissions: readonly string[];
  sections?: readonly string[] | null;
}) {
  return (
    <nav aria-label="Dashboard" className="hidden w-56 shrink-0 lg:block">
      <div
        className={cn(
          CARD,
          'sticky top-lg max-h-[calc(100dvh-var(--space-2xl))] overflow-y-auto p-sm',
        )}
      >
        <DashboardNav permissions={permissions} sections={sections} />
      </div>
    </nav>
  );
}
