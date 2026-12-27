import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { getServerEnv } from '@/lib/env';

/**
 * NFR-11. A rule matches every address that begins with it, so `/me` alone would also block
 * `/members`. The result of a certificate check is not listed: it says `noindex` itself, and a
 * crawler has to be let in to read that.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  // Decided when it is asked for: one build may run as staging and as production.
  await connection();
  const { APP_ENV, SITE_URL } = getServerEnv();
  if (APP_ENV !== 'production')
    return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',
        '/me$',
        '/me/',
        '/api/',
        '/login',
        '/register',
        '/forgot-password',
        '/set-password',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
