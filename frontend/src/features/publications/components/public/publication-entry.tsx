import { ExternalLink, FileDown, Quote } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';
import { CopyButton } from '@/components/shared/copy-button';
import { IconTile } from '@/components/shared/icon-tile';
import { Badge } from '@/components/ui/badge';
import { CARD } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { formatDay } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { PublicationIcon } from '../../type-icon';
import type { Publication } from '../../types';

/** PUB-01..05: one entry of the list, with everything needed to read and cite it. */
export function PublicationEntry({
  publication,
}: {
  publication: Publication;
}) {
  const { slug, title, type, authors, doi, xploreUrl, citation } = publication;
  return (
    <article
      id={slug}
      className="grid scroll-mt-32 gap-md border-t border-border py-xl sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-lg"
    >
      <IconTile>
        <PublicationIcon code={type.code} />
      </IconTile>
      <div className="flex min-w-0 flex-col gap-md">
        <div className="flex flex-col gap-sm">
          <div className="flex flex-wrap items-center gap-sm">
            <Badge variant="accent">{type.name}</Badge>
            <time
              dateTime={publication.publicationDate}
              className="type-small text-muted tabular-nums"
            >
              {formatDay(publication.publicationDate)}
            </time>
          </div>
          <h2 className="max-w-[48ch] type-h3 text-balance break-words text-primary">
            {title}
          </h2>
          <p className="type-body text-primary">
            {authors.map((author, index) => (
              <Fragment key={author.slug ?? `${author.fullName}-${index}`}>
                {index > 0 && ', '}
                {author.slug ? (
                  <Link
                    href={`/members/${author.slug}`}
                    className="font-medium underline decoration-primary-500 underline-offset-4 hover:decoration-2"
                  >
                    {author.fullName}
                  </Link>
                ) : (
                  author.fullName
                )}
              </Fragment>
            ))}
          </p>
          <p className="type-body text-secondary italic">{publication.venue}</p>
        </div>
        <details className="max-w-[65ch]">
          <summary className="w-fit cursor-pointer type-small font-medium text-primary">
            Abstract<span className="sr-only"> of {title}</span>
          </summary>
          <p className="pt-sm type-body break-words whitespace-pre-wrap text-secondary">
            {publication.abstract}
          </p>
        </details>
        <div className={cn(CARD, 'flex max-w-[65ch] gap-md p-md')}>
          <Quote
            aria-hidden
            strokeWidth={1.5}
            className="mt-xs size-5 shrink-0 text-primary-500"
          />
          <p className="min-w-0 type-small break-words text-secondary">
            {citation}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-lg gap-y-sm">
          <CopyButton text={citation} label="Copy citation" about={title} />
          {publication.hasPdf && (
            <TextLink
              href={`/publications/${slug}/pdf`}
              prefetch={false}
              className="inline-flex items-center gap-xs"
            >
              <FileDown aria-hidden strokeWidth={1.5} className="size-4" />
              PDF<span className="sr-only"> of {title}</span>
            </TextLink>
          )}
          {doi && (
            <Source href={`https://doi.org/${doi}`} title={title}>
              DOI
            </Source>
          )}
          {xploreUrl && (
            <Source href={xploreUrl} title={title}>
              IEEE Xplore
            </Source>
          )}
        </div>
      </div>
    </article>
  );
}

function Source({
  href,
  title,
  children,
}: {
  href: string;
  title: string;
  children: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-xs font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
    >
      <ExternalLink aria-hidden strokeWidth={1.5} className="size-4" />
      {children}
      <span className="sr-only">: {title} (opens in a new tab)</span>
    </a>
  );
}
