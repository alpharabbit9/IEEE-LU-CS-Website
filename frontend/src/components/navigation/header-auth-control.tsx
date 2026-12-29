import Link from 'next/link';
import { buttonClassName, GHOST_ON_BAR } from '@/components/ui/button';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { ProfileMenu } from '@/features/auth/components/profile-menu';

/**
 * Header right side: `[Login] [Join Us]` when signed out, `[bell] [Profile ▾]` when signed in (prd.md
 * §4.1). On phones Join Us is found in the menu, so the bar never gets crowded.
 */
export function HeaderAuthControl({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <div className="flex items-center gap-xs">
        <NotificationBell />
        <ProfileMenu />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-xs">
      <Link href="/login" className={buttonClassName('ghost', GHOST_ON_BAR)}>
        Login
      </Link>
      <Link
        href="/join"
        className={buttonClassName(
          'ghost',
          'rounded-md bg-(--bar-ink) text-(--bar-paper) hover:bg-(--bar-ink)/85 hover:text-(--bar-paper) active:bg-(--bar-ink)/85 active:text-(--bar-paper) max-sm:hidden',
        )}
      >
        Join Us
      </Link>
    </div>
  );
}
