import { LogIn } from 'lucide-react';
import type { Metadata } from 'next';
import { Alert } from '@/components/ui/alert';
import { TextLink } from '@/components/ui/text-link';
import { AuthCard } from '@/features/auth/components/auth-card';
import { LoginForm } from '@/features/auth/components/login-form';
import { safeNextPath } from '@/lib/auth/safe-next';

export const metadata: Metadata = {
  title: 'Sign in',
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const registerHref =
    next === '/' ? '/register' : `/register?next=${encodeURIComponent(next)}`;

  return (
    <AuthCard
      icon={LogIn}
      title="Sign in"
      description="Members of the chapter sign in with their email and password."
      footer={
        <>
          Club member without an account yet?{' '}
          <TextLink href={registerHref}>Create your account</TextLink>
        </>
      }
    >
      <div className="flex flex-col gap-md">
        {params.registered === '1' && (
          <Alert variant="success">
            Your account is ready. Sign in to continue.
          </Alert>
        )}
        <LoginForm next={next} />
      </div>
    </AuthCard>
  );
}
