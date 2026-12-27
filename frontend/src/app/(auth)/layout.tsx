import type { ReactNode } from 'react';
import { NetworkMotif } from '@/components/shared/network-motif';

/**
 * Sign-in, sign-up and password pages: one centred column, 32rem at most. Named sizes such as
 * `max-w-lg` would resolve to the spacing tokens (`lg` = 24px, theme.css), so the numeric scale
 * is used. The card stands half on the dark band that continues the header.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate">
      <div
        aria-hidden
        className="inverse-surface absolute inset-x-0 top-0 -z-10 h-64 overflow-hidden"
      >
        <div className="absolute inset-0 opacity-60">
          <NetworkMotif name="mesh" />
        </div>
        <div className="animate-grow-line absolute inset-x-0 bottom-0 h-1 bg-primary-500" />
      </div>
      <div className="page-container flex justify-center py-2xl">
        <div className="animate-enter w-full max-w-128">{children}</div>
      </div>
    </div>
  );
}
