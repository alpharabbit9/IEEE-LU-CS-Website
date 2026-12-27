import type { Metadata } from 'next';
import { HistoryView } from '@/features/history/components/admin/history-view';
import { requireHistoryAccess } from '@/features/history/history-access';

export const metadata: Metadata = {
  title: 'History',
};

/** HIS-04. */
export default async function DashboardHistoryPage() {
  return (await requireHistoryAccess()) && <HistoryView />;
}
