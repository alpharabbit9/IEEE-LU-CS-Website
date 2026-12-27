import Link from 'next/link';
import { buttonClassName, GHOST_ON_INVERSE } from '@/components/ui/button';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { ProfileMenu } from '@/features/auth/components/profile-menu';

/**
 * Header right side: `[Join Us] [Login]` when signed out, `[bell] [Profile ▾]` when signed in (prd.md
 * §4.1). On phones Join Us is found in the menu, so the bar never gets crowded.
 */
export function HeaderAuthControl({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <div className="flex items-center gap-sm">
        <NotificationBell />
        <ProfileMenu />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-sm">
      <Link
        href="/join"
        className={buttonClassName('primary', 'max-sm:hidden')}
      >
        Join Us
      </Link>
      <Link
        href="/login"
        className={buttonClassName('ghost', GHOST_ON_INVERSE)}
      >
        Login
      </Link>
    </div>
  );
}
