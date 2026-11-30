import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button';
import { AuthCard } from '@/features/auth/components/auth-card';
import { SetPasswordForm } from '@/features/auth/components/set-password-form';
import { isSignedIn } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Choose a password · IEEE CS LU SB Chapter',
  robots: { index: false, follow: false },
};

/** Landing page of invite and reset links: /auth/callback has already established the session. */
export default async function SetPasswordPage() {
  if (!(await isSignedIn())) {
    return (
      <AuthCard
        title="This link has expired"
        description="Password links work once and only for a limited time. Request a new one and use it soon after it arrives."
      >
        <Link href="/forgot-password" className={buttonClassName('secondary')}>
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Choose a password"
      description="You will use it with your email address to sign in."
    >
      <SetPasswordForm />
    </AuthCard>
  );
}
