import type { Metadata } from 'next';
import { CategoriesView } from '@/features/events/components/admin/categories-view';
import { requireEventAccess } from '@/features/events/event-access';

export const metadata: Metadata = {
  title: 'Event categories',
};

export default async function EventCategoriesPage() {
  return (
    (await requireEventAccess('canManageCategories')) && <CategoriesView />
  );
}
