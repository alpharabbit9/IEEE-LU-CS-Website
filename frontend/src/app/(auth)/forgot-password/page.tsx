import { KeyRound } from 'lucide-react';
import type { Metadata } from 'next';
import { Alert } from '@/components/ui/alert';
import { TextLink } from '@/components/ui/text-link';
import { AuthCard } from '@/features/auth/components/auth-card';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { MESSAGES } from '@/features/auth/error-messages';

export const metadata: Metadata = {
  title: 'Reset your password',
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<'/forgot-password'>) {
  const linkExpired = (await searchParams).link === 'expired';

  return (
    <AuthCard
      icon={KeyRound}
      title="Reset your password"
      description="Enter the email address of your account and we will send you a link to choose a new password."
      footer={
        <>
          Remembered it? <TextLink href="/login">Sign in</TextLink>
        </>
      }
    >
      <div className="flex flex-col gap-md">
        {linkExpired && <Alert variant="error">{MESSAGES.linkExpired}</Alert>}
        <ForgotPasswordForm />
      </div>
    </AuthCard>
  );
}
