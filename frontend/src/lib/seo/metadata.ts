import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/site';

interface PageSeo {
  /** Without the site's name, which the layout adds. Null: the name alone, for Home. */
  title: string | null;
  description: string;
  /** The one address of this page. Filters and page numbers all point back to it. */
  path: string;
  /** A share picture of its own; otherwise the chapter's. */
  image?: string;
  type?: 'website' | 'article' | 'profile';
}

/**
 * Everything a search engine or a chat app shows about a public page (NFR-04, ADR 0039). Next
 * replaces `openGraph` as a whole when a page sets it, so every page gets the complete set.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = '/og/site',
  type = 'website',
}: PageSeo): Metadata {
  return {
    ...(title ? { title } : { title: { absolute: SITE_NAME } }),
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: 'en_GB',
      title: title ?? SITE_NAME,
      description,
      url: path,
      images: [
        { url: image, width: 1200, height: 630, alt: title ?? SITE_NAME },
      ],
    },
    twitter: { card: 'summary_large_image' },
  };
}
