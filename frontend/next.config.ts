import type { NextConfig } from 'next';
import { PHASE_TEST } from 'next/constants';
import { getServerEnv } from './src/lib/env';
import {
  HTTPS_ONLY_HEADER,
  STATIC_SECURITY_HEADERS,
} from './src/lib/security-headers';

const NOINDEX = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

/** Uploaded pictures come from the project's public storage and nowhere else. */
function storageImages(supabaseUrl: string | undefined): NextConfig['images'] {
  if (!supabaseUrl) return {};
  const { origin, hostname } = new URL(supabaseUrl);
  return {
    remotePatterns: [new URL(`${origin}/storage/v1/object/public/**`)],
    // Next refuses to fetch pictures from this machine, except when storage itself runs here.
    dangerouslyAllowLocalIP: ['localhost', '127.0.0.1'].includes(hostname),
  };
}

export default function nextConfig(phase: string): NextConfig {
  // Fail fast on a bad environment when the dev server starts or the app builds. Unit tests
  // provide their own values.
  if (phase !== PHASE_TEST) getServerEnv();

  // Set by the host's build; the same values as on the server, for errors in the browser.
  const isDeployed = ['staging', 'production'].includes(
    process.env.APP_ENV ?? '',
  );

  return {
    env: {
      NEXT_PUBLIC_APP_ENV: process.env.APP_ENV ?? 'development',
      NEXT_PUBLIC_APP_VERSION: process.env.APP_VERSION ?? '',
    },
    poweredByHeader: false,
    images: storageImages(process.env.NEXT_PUBLIC_SUPABASE_URL),
    // The dev server would otherwise print every Server Action's arguments, which for sign-in and
    // registration include the password (AGENTS.md §8: never log passwords or personal data).
    logging: { serverFunctions: false },
    // forbidden() and app/forbidden.tsx answer a signed-in non-admin with a real 403 (ADR 0007 §4).
    // Uploads pass through `proxy.ts`, where Next cuts a body off at 10 MB unless told otherwise; the
    // largest file is a 10 MB report and the form around it needs a little more.
    experimental: { authInterrupts: true, proxyClientMaxBodySize: '11mb' },
    // The dashboard is never indexed, including its 403 and error responses (ADR 0007 §5).
    async headers() {
      return [
        {
          source: '/:path*',
          headers: [
            ...STATIC_SECURITY_HEADERS,
            ...(isDeployed ? [HTTPS_ONLY_HEADER] : []),
          ],
        },
        { source: '/me', headers: NOINDEX },
        { source: '/dashboard', headers: NOINDEX },
        { source: '/dashboard/:path*', headers: NOINDEX },
      ];
    },
  };
}
