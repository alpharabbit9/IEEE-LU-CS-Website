import type { Metadata } from 'next';
import { AppShell } from '@/components/shared/app-shell';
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

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={generalSans.variable}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
