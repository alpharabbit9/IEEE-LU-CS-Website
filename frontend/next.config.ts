import type { NextConfig } from 'next';
import { PHASE_TEST } from 'next/constants';
import { getServerEnv } from './src/lib/env';

const NOINDEX = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

export default function nextConfig(phase: string): NextConfig {
  // Fail fast on a bad environment when the dev server starts or the app builds. Unit tests
  // provide their own values.
  if (phase !== PHASE_TEST) getServerEnv();

  return {
    poweredByHeader: false,
    // The dev server would otherwise print every Server Action's arguments, which for sign-in and
    // registration include the password (AGENTS.md §8: never log passwords or personal data).
    logging: { serverFunctions: false },
    // forbidden() and app/forbidden.tsx answer a signed-in non-admin with a real 403 (ADR 0007 §4).
    experimental: { authInterrupts: true },
    // The dashboard is never indexed, including its 403 and error responses (ADR 0007 §5).
    async headers() {
      return [
        { source: '/dashboard', headers: NOINDEX },
        { source: '/dashboard/:path*', headers: NOINDEX },
      ];
    },
  };
}
