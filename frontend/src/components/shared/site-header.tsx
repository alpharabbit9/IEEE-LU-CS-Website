import Image from 'next/image';
import Link from 'next/link';
import { DesktopNav } from '@/components/navigation/desktop-nav';
import { HeaderAuthControl } from '@/components/navigation/header-auth-control';
import { MobileNav } from '@/components/navigation/mobile-nav';
import type { NavItem } from '@/features/settings/types';

interface SiteHeaderProps {
  signedIn: boolean;
  chapterName: string;
  /** HEADER navigation, already filtered by the API for this visitor (ADM-04). */
  items: NavItem[];
}

// The logo's lettering is white and the logo is never recoloured (design.md §1), so the header is
// a near-black bar. Links come from `navigation_items` (Phase 09); Login / Profile from Phase 04.
export function SiteHeader({ signedIn, chapterName, items }: SiteHeaderProps) {
  return (
    <header className="inverse-surface">
      <div className="page-container flex items-center justify-between gap-md py-md">
        <Link href="/" className="shrink-0 rounded-sm">
          <Image
            src="/assets/brand/ieeelogo.png"
            alt={`${chapterName} — home`}
            width={500}
            height={175}
            priority
            className="h-2xl lg:h-3xl w-auto"
          />
        </Link>
        <div className="flex items-center gap-md">
          <DesktopNav items={items} />
          <HeaderAuthControl signedIn={signedIn} />
          <MobileNav items={items} />
        </div>
      </div>
    </header>
  );
}
