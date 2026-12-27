import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The look of an inline link, for an `<a>` or a button that opens something. */
export const TEXT_LINK =
  'font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2';

type LinkProps = ComponentProps<typeof Link>;

/**
 * Inline link. The text stays ink: brand orange is too light for text on light surfaces
 * (design.md §10), so orange appears only as the underline.
 */
export function TextLink({ className, ...props }: LinkProps) {
  return <Link className={cn(TEXT_LINK, className)} {...props} />;
}

/** The way on to all of something, beside or below a section. */
export function ArrowLink({ className, children, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        TEXT_LINK,
        'group/arrow inline-flex items-center gap-sm type-body font-medium',
        className,
      )}
      {...props}
    >
      {children}
      <ArrowRight
        aria-hidden
        strokeWidth={1.5}
        className="size-5 shrink-0 transition-[translate] duration-base ease-out motion-safe:group-hover/arrow:translate-x-1"
      />
    </Link>
  );
}

/** The way back to the list a page belongs to, above its title. */
export function BackLink({ className, children, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        'group/back inline-flex w-fit items-center gap-sm rounded-sm type-small font-medium text-secondary underline-offset-4 hover:text-primary hover:underline',
        className,
      )}
      {...props}
    >
      <ArrowLeft
        aria-hidden
        strokeWidth={1.5}
        className="size-4 shrink-0 transition-[translate] duration-base ease-out motion-safe:group-hover/back:-translate-x-1"
      />
      {children}
    </Link>
  );
}
