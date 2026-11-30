import type { Metadata } from 'next';
import { AppShell } from '@/components/shared/app-shell';
import { QueryProvider } from '@/components/shared/query-provider';
import { getSiteChrome } from '@/features/settings/public-site';
import { getSignedInUserId } from '@/lib/auth/session';
import { generalSans } from '@/lib/fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'IEEE CS LU SB Chapter',
  description:
    'IEEE Computer Society Leading University Student Branch Chapter: events, members and archive.',
  // The favicon waits for the IEEE branding rules (Q-11): the logo is a wide lockup, so a square
  // icon needs a decision on how the mark may be cropped. An empty icon stops the browser
  // requesting a missing /favicon.ico.
  icons: { icon: 'data:,' },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  // The header needs to know whether to show Login or Profile, so every page reads the session.
  const userId = await getSignedInUserId();
  // Header and footer come from settings and navigation (FOOT-01), cached and shared by everyone.
  const chrome = await getSiteChrome();

  return (
    <html lang="en" className={generalSans.variable}>
      <body>
        {/* Keyed by user: signing in, out or as someone else starts an empty query cache, so no
            cached data of one session survives into the next. */}
        <QueryProvider key={userId ?? 'signed-out'}>
          <AppShell signedIn={userId !== null} chrome={chrome}>
            {children}
          </AppShell>
        </QueryProvider>
      </body>
    </html>
  );
}
