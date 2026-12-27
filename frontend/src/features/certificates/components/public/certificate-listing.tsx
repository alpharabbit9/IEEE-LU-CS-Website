import { Award } from 'lucide-react';
import { IconTile } from '@/components/shared/icon-tile';
import { TextLink } from '@/components/ui/text-link';
import { formatDay } from '@/lib/dates';
import { type MemberCertificate, TYPE_LABELS } from '../../types';
import { groupCode } from '../../verification-code';

/** MEM-09, PRIV-03: on a member's profile, with the way to check each one. */
export function CertificateListing({
  certificates,
}: {
  certificates: MemberCertificate[];
}) {
  return (
    <ul className="flex flex-col">
      {certificates.map(
        ({ title, type, event, issueDate, verificationCode }) => (
          <li
            key={verificationCode}
            className="flex gap-md border-t border-border py-md"
          >
            <IconTile size="sm">
              <Award aria-hidden strokeWidth={1.5} className="size-5" />
            </IconTile>
            <div className="flex min-w-0 flex-col items-start gap-xs">
              <h3 className="type-h4 break-words text-primary">{title}</h3>
              <p className="type-small break-words text-secondary tabular-nums">
                {event && `${event} · `}
                {TYPE_LABELS[type]} ·{' '}
                <time dateTime={issueDate}>{formatDay(issueDate)}</time>
              </p>
              <p className="type-small break-all text-muted tabular-nums">
                {groupCode(verificationCode)}
              </p>
              <TextLink href={`/verify/${verificationCode}`}>
                Verify<span className="sr-only"> {title}</span>
              </TextLink>
            </div>
          </li>
        ),
      )}
    </ul>
  );
}
