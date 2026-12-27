import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MyCertificatesView } from '@/features/certificates/components/my-certificates-view';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'My certificates',
  robots: { index: false, follow: false },
};

/** CER-08. `proxy.ts` already sends signed-out visitors to /login. */
export default async function MyCertificatesPage() {
  if (!(await getAccessToken())) redirect('/login?next=/me/certificates');
  return (
    <div className="animate-enter page-container py-xl lg:py-2xl">
      <MyCertificatesView />
    </div>
  );
}
