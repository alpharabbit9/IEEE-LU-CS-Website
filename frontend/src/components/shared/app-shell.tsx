import type { ReactNode } from 'react';
import type { SiteChrome } from '@/features/settings/public-site';
import { CHAPTER_NAME } from '@/lib/site';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { SkipLink } from './skip-link';

interface AppShellProps {
  children: ReactNode;
  /** Read once by the root layout from the session cookie. */
  signedIn: boolean;
  /** Settings and navigation read by the root layout; empty when the API is unreachable. */
  chrome?: SiteChrome;
}

const EMPTY_CHROME: SiteChrome = { settings: {}, header: [], footer: [] };

/** The chrome around every page: skip link, header, the one <main>, footer. */
export function AppShell({
  children,
  signedIn,
  chrome = EMPTY_CHROME,
}: AppShellProps) {
  const chapterName = chrome.settings['chapter.name'] ?? CHAPTER_NAME;
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader
        signedIn={signedIn}
        chapterName={chapterName}
        items={chrome.header}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter
        chapterName={chapterName}
        settings={chrome.settings}
        items={chrome.footer}
      />
    </div>
  );
}
