import Image from 'next/image';
import Link from 'next/link';
import { DesktopNav } from '@/components/navigation/desktop-nav';
import { HeaderAuthControl } from '@/components/navigation/header-auth-control';
import { MobileNav } from '@/components/navigation/mobile-nav';
import { ThemeToggle } from '@/features/theme/components/theme-toggle';
import type { NavItem } from '@/features/settings/types';
import { FloatingBar } from './floating-bar';

interface SiteHeaderProps {
  signedIn: boolean;
  chapterName: string;
  /** HEADER navigation, already filtered by the API for this visitor (ADM-04). */
  items: NavItem[];
}

/**
 * The logo at the top left of a near-black band that every page opens with, and at the right a bar
 * that floats over the page and stays while scrolling. The logo's lettering is white and the logo is
 * never recoloured (design.md §1), so it stays on the band and scrolls away with it. Links come from
 * `navigation_items` (Phase 09).
 */
export function SiteHeader({ signedIn, chapterName, items }: SiteHeaderProps) {
  return (
    <header className="inverse-surface">
      <div className="page-container flex h-20 items-center lg:h-24">
        <Link href="/" className="relative z-10 shrink-0 rounded-sm">
          <Image
            // The path of the Home hero starts here (components/path-field).
            data-path-source
            src="/assets/brand/ieeelogo.png"
            alt={`${chapterName} — home`}
            width={500}
            height={175}
            priority
            className="h-2xl w-auto max-[359px]:h-xl lg:h-3xl"
          />
        </Link>
      </div>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 page-container flex h-20 items-center justify-end lg:h-24 print:hidden">
        <FloatingBar>
          <DesktopNav items={items} />
          <div className="flex items-center gap-xs">
            <ThemeToggle className="rounded-md hover:bg-current/10 hover:text-current max-lg:hidden" />
            <HeaderAuthControl signedIn={signedIn} />
            <MobileNav items={items} />
          </div>
        </FloatingBar>
      </div>
    </header>
  );
}
