import Link from 'next/link';
import { buttonClassName } from '@/components/ui/button';

/** Links between the pages of a list of people. */
export function PeoplePages({
  firstHref,
  nextHref,
}: {
  firstHref: string | null;
  nextHref: string | null;
}) {
  if (!firstHref && !nextHref) return null;
  return (
    <nav aria-label="Pages" className="flex justify-between gap-md">
      {firstHref ? (
        <Link href={firstHref} className={buttonClassName('secondary')}>
          First page
        </Link>
      ) : (
        <span />
      )}
      {nextHref && (
        <Link href={nextHref} className={buttonClassName('secondary')}>
          Next page
        </Link>
      )}
    </nav>
  );
}
