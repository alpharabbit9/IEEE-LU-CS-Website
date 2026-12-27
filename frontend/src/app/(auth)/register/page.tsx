import { UserRoundPlus } from 'lucide-react';
import type { Metadata } from 'next';
import { TextLink } from '@/components/ui/text-link';
import { AuthCard } from '@/features/auth/components/auth-card';
import { RegisterForm } from '@/features/auth/components/register-form';
import { safeNextPath } from '@/lib/auth/safe-next';

export const metadata: Metadata = {
  title: 'Create your account',
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  searchParams,
}: PageProps<'/register'>) {
  const next = safeNextPath((await searchParams).next);

  return (
    <AuthCard
      icon={UserRoundPlus}
      title="Create your account"
      description="Accounts are for registered members of the chapter. Your full name and IEEE ID must match the club roster."
      footer={
        <>
          Already have an account? <TextLink href="/login">Sign in</TextLink>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthCard>
  );
}
