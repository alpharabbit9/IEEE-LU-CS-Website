import { BadgeCheck, Ban, CircleHelp, type LucideIcon } from 'lucide-react';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { formatDay } from '@/lib/dates';
import { TYPE_LABELS, type Verification } from '../../types';
import { groupCode } from '../../verification-code';

const STATES: Record<
  Verification['status'],
  { icon: LucideIcon; title: string; text: string }
> = {
  VALID: {
    icon: BadgeCheck,
    title: 'This certificate is valid',
    text: 'It was issued by the chapter to the person named below.',
  },
  REVOKED: {
    icon: Ban,
    title: 'This certificate was revoked',
    text: 'The chapter issued it, but it no longer counts.',
  },
  INVALID: {
    icon: CircleHelp,
    title: 'We do not know this certificate',
    text: 'No certificate of our chapter has this code. Compare it with the printed one, letter by letter.',
  },
};

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/**
 * CER-04, CER-07. design.md §11: ink, a thin line of orange and the logo, no colour for good or bad.
 * The status is told by the icon and the words.
 */
export function VerificationResult({
  result,
  code,
}: {
  result: Verification;
  code: string;
}) {
  const { icon: Icon, title, text } = STATES[result.status];
  const facts =
    result.status === 'INVALID'
      ? []
      : ([
          ['Awarded to', result.recipient],
          ['Certificate', result.title],
          ['Type', TYPE_LABELS[result.type]],
          [
            result.type === 'ACHIEVEMENT' ? 'Achievement' : 'Event',
            result.event,
          ],
          ['Issued on', formatDay(result.issueDate)],
          ['Revoked on', result.revokedOn && formatDay(result.revokedOn)],
          ['Issued by', result.issuedBy],
        ].filter(([, value]) => value) as [string, string][]);
  return (
    // Printed certificates never change, so neither does this page: always the light palette (§11).
    <article
      data-theme="light"
      className="animate-enter border border-primary-500 bg-surface-card"
    >
      <div className="inverse-surface inline-block p-md">
        <Image
          src="/assets/brand/ieeelogo.png"
          alt="IEEE Computer Society"
          width={500}
          height={175}
          className="h-2xl w-auto"
        />
      </div>
      <div className="flex flex-col gap-xl p-lg sm:p-xl lg:p-2xl">
        <header className="flex flex-col gap-md sm:flex-row sm:items-start sm:gap-lg">
          <span
            aria-hidden
            className="animate-enter flex size-14 shrink-0 items-center justify-center rounded-pill border border-primary-500 text-primary"
            style={order(1)}
          >
            <Icon strokeWidth={1.5} className="size-6" />
          </span>
          <div className="animate-enter flex flex-col gap-xs" style={order(2)}>
            <h1 className="type-h1 text-balance text-primary">{title}</h1>
            <p className="max-w-[52ch] type-body-lg text-primary">{text}</p>
          </div>
        </header>
        {facts.length > 0 && (
          <dl className="animate-enter flex flex-col" style={order(3)}>
            {facts.map(([label, value]) => (
              <div
                key={label}
                className="grid gap-x-lg gap-y-xs border-t border-border py-md sm:grid-cols-[10rem_minmax(0,1fr)]"
              >
                <dt className="type-body text-primary">{label}</dt>
                <dd className="type-body font-medium break-words text-primary">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="type-small break-all text-primary tabular-nums">
          Code {groupCode(code)}
        </p>
      </div>
    </article>
  );
}
