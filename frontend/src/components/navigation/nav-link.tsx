import Link from 'next/link';
import type { ReactNode } from 'react';
import { isInternalUrl } from './nav-links';

interface NavLinkProps {
  url: string;
  active?: boolean;
  className?: string;
  onNavigate?: () => void;
  children: ReactNode;
}

/** One navigation link; the current page carries `aria-current="page"`. */
export function NavLink({
  url,
  active = false,
  className,
  onNavigate,
  children,
}: NavLinkProps) {
  const shared = {
    className,
    'aria-current': active ? ('page' as const) : undefined,
    onClick: onNavigate,
  };
  if (isInternalUrl(url)) {
    return (
      <Link href={url} {...shared}>
        {children}
      </Link>
    );
  }
  return (
    <a href={url} rel="noopener noreferrer" {...shared}>
      {children}
    </a>
  );
}
