'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { chooseTheme, currentTheme } from '../theme';

/**
 * Switches between light and dark (NFR-09). The server cannot know what the system prefers, so both
 * faces are in the page and CSS shows the one that fits.
 */
export function ThemeToggle({
  className,
  withLabel = false,
}: {
  className?: string;
  /** Shows the words, where there is room for them. */
  withLabel?: boolean;
}) {
  const words = withLabel ? 'px-sm type-body-lg' : 'sr-only';
  return (
    <button
      type="button"
      onClick={() => chooseTheme(currentTheme() === 'dark' ? 'light' : 'dark')}
      className={cn(
        'inline-flex h-11 min-w-11 items-center justify-center rounded-sm transition-colors duration-fast hover:text-primary-500',
        withLabel && 'px-md hover:text-primary hover:underline',
        className,
      )}
    >
      <span className="inline-flex items-center dark:hidden">
        <Moon aria-hidden strokeWidth={1.5} className="size-5" />
        <span className={words}>Switch to dark theme</span>
      </span>
      <span className="hidden items-center dark:inline-flex">
        <Sun aria-hidden strokeWidth={1.5} className="size-5" />
        <span className={words}>Switch to light theme</span>
      </span>
    </button>
  );
}
