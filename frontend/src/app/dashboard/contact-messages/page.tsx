import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { ContactInboxView } from '@/features/contact/components/contact-inbox-view';
import { CONTACT_MANAGE_PERMISSION } from '@/features/contact/permissions';
import { getDashboardAccess } from '@/features/dashboard/access';

export const metadata: Metadata = {
  title: 'Contact messages',
};

/** CON-02. The API checks `contact.manage` on every request; this keeps the page itself out of reach. */
export default async function ContactMessagesPage() {
  const access = await getDashboardAccess();
  if (access.status !== 'granted') return null;
  if (!access.session.permissions.includes(CONTACT_MANAGE_PERMISSION)) {
    forbidden();
  }

  return <ContactInboxView />;
}
