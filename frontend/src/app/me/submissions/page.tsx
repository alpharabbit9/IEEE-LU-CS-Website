import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MySubmissionsView } from '@/features/submissions/components/my-submissions-view';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'My submissions',
  robots: { index: false, follow: false },
};

/** SUB-03. `proxy.ts` already sends signed-out visitors to /login. */
export default async function MySubmissionsPage() {
  if (!(await getAccessToken())) redirect('/login?next=/me/submissions');
  return (
    <div className="animate-enter page-container py-xl lg:py-2xl">
      <MySubmissionsView />
    </div>
  );
}
