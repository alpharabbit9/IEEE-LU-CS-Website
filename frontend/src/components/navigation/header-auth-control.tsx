import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button';
import { ProfileMenu } from '@/features/auth/components/profile-menu';

/** Header right side (plan.md Phase 04): `[Login]` when signed out, `[Profile ▾]` when signed in. */
export function HeaderAuthControl({ signedIn }: { signedIn: boolean }) {
  if (signedIn) return <ProfileMenu />;
  return (
    <Link href="/login" className={buttonClassName('primary')}>
      Login
    </Link>
  );
}
