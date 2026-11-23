import Image from 'next/image';
import { CHAPTER_NAME } from '@/lib/site';

// The logo's lettering is white and the logo is never recoloured (design.md §1), so the header is a
// near-black bar. No links yet: nothing exists to link to (plan.md Phase 01); Phase 09 adds the nav.
export function SiteHeader() {
  return (
    <header className="inverse-surface">
      <div className="page-container py-md">
        <Image
          src="/assets/brand/ieeelogo.png"
          alt={CHAPTER_NAME}
          width={500}
          height={175}
          priority
          className="h-2xl lg:h-3xl w-auto"
        />
      </div>
    </header>
  );
}
