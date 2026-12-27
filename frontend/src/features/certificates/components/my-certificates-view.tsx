'use client';

import { Award, Download } from 'lucide-react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Reveal } from '@/components/shared/reveal';
import { Alert } from '@/components/ui/alert';
import { buttonClassName } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { formatDay, formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { myPdfHref, useMyCertificates } from '../hooks/use-certificates';
import { type MyCertificate, TYPE_LABELS } from '../types';
import { groupCode } from '../verification-code';
import { CertificateStatusBadge } from './certificate-status-badge';
import { QrCode } from './qr-code';

/** `/me/certificates` (CER-08). */
export function MyCertificatesView() {
  const { data, isPending, isError } = useMyCertificates();
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="My certificates">
        Download them, or send the link: anyone who opens it sees that your
        certificate is genuine.
      </PageHeader>
      {isPending && (
        <div className="flex flex-col gap-md">
          <span className="sr-only" role="status">
            Loading your certificates…
          </span>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load your certificates. Try again in a moment.
        </Alert>
      )}
      {data?.length === 0 && (
        <EmptyList icon={Award}>
          No certificates yet. They appear here when the chapter issues one to
          you.
        </EmptyList>
      )}
      {data && data.length > 0 && (
        <ul className="grid gap-md lg:grid-cols-2 lg:gap-lg">
          {data.map((certificate, index) => (
            <Reveal
              as="li"
              key={certificate.id}
              index={Math.min(index, 4)}
              className="flex min-w-0"
            >
              <Item certificate={certificate} />
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}

function Item({ certificate }: { certificate: MyCertificate }) {
  const { id, title, type, event, issueDate, verificationCode, revokedAt } =
    certificate;
  return (
    <article
      className={cn(
        CARD,
        'flex w-full flex-col gap-lg p-lg sm:flex-row sm:justify-between',
      )}
    >
      <div className="flex min-w-0 flex-col items-start gap-sm">
        <CertificateStatusBadge isRevoked={revokedAt !== null} />
        <h2 className="type-h4 break-words text-primary">{title}</h2>
        <p className="type-small break-words text-secondary tabular-nums">
          {event && `${event} · `}
          {TYPE_LABELS[type]} ·{' '}
          <time dateTime={issueDate}>{formatDay(issueDate)}</time>
        </p>
        <p className="type-small break-all text-muted tabular-nums">
          {groupCode(verificationCode)}
        </p>
        {revokedAt ? (
          <p className="type-small text-secondary">
            Revoked on {formatWhen(revokedAt)}. Ask the chapter if you think
            this is a mistake.
          </p>
        ) : (
          <div className="mt-auto flex flex-wrap items-center gap-md pt-sm">
            <a
              href={myPdfHref(id)}
              download
              className={buttonClassName('secondary')}
            >
              <Download aria-hidden strokeWidth={1.5} className="size-5" />
              Download<span className="sr-only"> {title}</span>
            </a>
            <TextLink href={`/verify/${verificationCode}`}>
              Verification page<span className="sr-only"> of {title}</span>
            </TextLink>
          </div>
        )}
      </div>
      {!revokedAt && <QrCode src={certificate.qrCode} title={title} />}
    </article>
  );
}
