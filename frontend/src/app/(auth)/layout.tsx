import type { ReactNode } from 'react';

/**
 * Sign-in, sign-up and password pages: one centred column, 32rem at most. Named sizes such as
 * `max-w-lg` would resolve to the spacing tokens (`lg` = 24px, theme.css), so the numeric scale
 * is used.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="page-container flex justify-center py-2xl">
      <div className="w-full max-w-128">{children}</div>
    </div>
  );
}
