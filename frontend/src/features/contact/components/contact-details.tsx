import {
  GraduationCap,
  type LucideIcon,
  Mail,
  MapPin,
  Share2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { ChapterContact } from '@/features/settings/chapter-contact';

const LINK =
  'font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2';

/** CON-01. Only what the chapter has filled in is listed. */
export function ContactDetails({ contact }: { contact: ChapterContact }) {
  const { email, university, place, social } = contact;
  return (
    <dl className="flex flex-col divide-y divide-border border-y border-border">
      {email && (
        <Detail icon={Mail} label="Email">
          <a href={`mailto:${email}`} className={`${LINK} break-all`}>
            {email}
          </a>
        </Detail>
      )}
      {university && (
        <Detail icon={GraduationCap} label="University">
          {university}
        </Detail>
      )}
      {place && (
        <Detail icon={MapPin} label="Address">
          <address className="not-italic">{place}</address>
        </Detail>
      )}
      {social.length > 0 && (
        <Detail icon={Share2} label="Follow us">
          <ul className="flex flex-wrap gap-x-md gap-y-xs">
            {social.map(({ url, label }) => (
              <li key={label}>
                <a href={url} rel="noopener noreferrer" className={LINK}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </Detail>
      )}
    </dl>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-xs py-md">
      <dt className="flex items-center gap-sm type-small text-muted">
        <Icon aria-hidden strokeWidth={1.5} className="size-5" />
        {label}
      </dt>
      <dd className="type-body-lg text-primary">{children}</dd>
    </div>
  );
}
