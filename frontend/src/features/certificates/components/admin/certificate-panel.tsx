'use client';

import { Download } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { buttonClassName } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { formatDay, formatWhen } from '@/lib/dates';
import { adminPdfHref, useCertificate } from '../../hooks/use-certificates';
import { type CertificateDetail, TYPE_LABELS } from '../../types';
import { groupCode } from '../../verification-code';
import { CertificateStatusBadge } from '../certificate-status-badge';
import { QrCode } from '../qr-code';
import { RevokeDialog } from './revoke-dialog';

/** One certificate in full, with its document, its address and the way to revoke it. */
export function CertificatePanel({
  id,
  canRevoke,
  onClose,
}: {
  id: string | null;
  canRevoke: boolean;
  onClose: () => void;
}) {
  const { data, isPending, isError } = useCertificate(id);
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      {id !== null && (
        <SheetContent side="right" closeLabel="Close certificate">
          <SheetTitle className="pr-2xl break-words">
            {data?.title ?? 'Certificate'}
          </SheetTitle>
          {isPending && (
            <div className="flex flex-col gap-sm">
              <span className="sr-only" role="status">
                Loading the certificate…
              </span>
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-40 w-full" />
            </div>
          )}
          {isError && (
            <Alert variant="error">
              We could not load this certificate. Try again in a moment.
            </Alert>
          )}
          {data && <Details certificate={data} canRevoke={canRevoke} />}
        </SheetContent>
      )}
    </Sheet>
  );
}

function Details({
  certificate,
  canRevoke,
}: {
  certificate: CertificateDetail;
  canRevoke: boolean;
}) {
  const { id, isRevoked, verificationCode } = certificate;
  const facts = [
    ['Person', certificate.recipient],
    ['Type', TYPE_LABELS[certificate.type]],
    ['For', certificate.event],
    ['Issued on', formatDay(certificate.issueDate)],
    ['Issued by', certificate.issuedBy ?? 'Unknown account'],
    ['Revoked on', certificate.revokedAt && formatWhen(certificate.revokedAt)],
    ['Revoked by', isRevoked && (certificate.revokedBy ?? 'Unknown account')],
    ['Reason', certificate.revocationReason],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  return (
    <>
      <div aria-live="polite">
        <CertificateStatusBadge isRevoked={isRevoked} />
      </div>
      <dl className="flex flex-col gap-md">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-xs">
            <dt className="type-small text-muted">{label}</dt>
            <dd className="type-body break-words whitespace-pre-wrap text-primary">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <section className="flex flex-col items-start gap-md border-t border-border pt-md">
        <h3 className="type-h4 text-primary">Verification</h3>
        <QrCode src={certificate.qrCode} title={certificate.title} />
        <p className="type-small break-all text-secondary tabular-nums">
          {groupCode(verificationCode)}
        </p>
        <TextLink href={`/verify/${verificationCode}`}>
          Open the verification page
        </TextLink>
      </section>
      {!isRevoked && (
        <div className="flex flex-wrap gap-sm border-t border-border pt-md">
          <a
            href={adminPdfHref(id)}
            download
            className={buttonClassName('secondary')}
          >
            <Download aria-hidden strokeWidth={1.5} className="size-5" />
            Download
          </a>
          {canRevoke && <RevokeDialog certificate={certificate} />}
        </div>
      )}
    </>
  );
}
