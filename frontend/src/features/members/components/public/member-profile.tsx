import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { ContentSection } from '@/components/shared/content-section';
import { Badge } from '@/components/ui/badge';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { AchievementListing } from '@/features/achievements/components/public/achievement-list';
import { CertificateListing } from '@/features/certificates/components/public/certificate-listing';
import { PostListing } from '@/features/posts/components/public/post-listing';
import type { PostCardData } from '@/features/posts/types';
import { ProjectListing } from '@/features/projects/components/public/project-listing';
import type { Project } from '@/features/projects/types';
import { PublicationListing } from '@/features/publications/components/public/publication-listing';
import type { Publication } from '@/features/publications/types';
import { formatDay } from '@/lib/dates';
import { LINK_LABELS, placeText, yearsActive } from '../../member-text';
import type { PublicMember } from '../../types';
import { MemberAvatar } from '../member-avatar';
import { MemberJourney } from './member-journey';
import { ParticipationList } from './participation-list';
import { PositionHistory } from './position-history';
import { cn } from '@/lib/utils';

const order = (index: number) => ({ '--enter-index': index }) as CSSProperties;

/** MEM-04..06, ALU-02. A part without data is left out (MEM-14). */
export function MemberProfile({
  member,
  posts = [],
  projects = [],
  publications = [],
}: {
  member: PublicMember;
  posts?: PostCardData[];
  projects?: Project[];
  publications?: Publication[];
}) {
  const { fullName, preferredName, bio, email, phone, links } = member;
  const isAlumni = member.membershipStatus === 'ALUMNI';
  const years = yearsActive(member);
  const place = placeText(member.department, member.batch);
  const facts = [
    ['University', member.university],
    ['Department', member.department],
    ['Batch', member.batch],
    ['Joined the chapter', member.joiningDate && formatDay(member.joiningDate)],
    ['Alumni since', member.alumniSince && formatDay(member.alumniSince)],
    ['IEEE membership', member.ieeeMembershipStatus],
    ['IEEE Computer Society membership', member.ieeeCsMembershipStatus],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));
  const current = member.positions.filter(({ endDate }) => endDate === null);
  const reachable = email || phone || links.length > 0;

  return (
    <article>
      <header className="inverse-surface relative">
        <div className="page-container flex flex-col items-start gap-lg pt-2xl pb-3xl sm:flex-row sm:items-end lg:gap-xl">
          <MemberAvatar
            name={fullName}
            photoUrl={member.photoUrl}
            priority
            sizes="(min-width: 64rem) 256px, 176px"
            className="animate-enter size-44 rounded-lg type-display lg:size-64"
          />
          <div className="flex min-w-0 flex-col items-start gap-sm">
            <div className="animate-enter" style={order(1)}>
              <Badge variant="accent">
                {isAlumni ? 'Alumni' : 'IEEE CS Member'}
              </Badge>
            </div>
            <h1
              className="animate-enter type-display text-balance break-words"
              style={order(2)}
            >
              {fullName}
            </h1>
            {current.length > 0 && (
              <ul
                className="animate-enter flex flex-col gap-xs type-h4"
                style={order(3)}
              >
                {current.map(({ title, team, session, startDate }) => (
                  <li key={`${title}-${startDate}`}>
                    {team ? `${title}, ${team}` : title}{' '}
                    <span className="font-normal tabular-nums">
                      · {session}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {(preferredName || place || years) && (
              <p className="animate-enter type-body-lg" style={order(4)}>
                {[
                  preferredName !== fullName && preferredName
                    ? `Goes by ${preferredName}`
                    : null,
                  place,
                  years,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>
        <div
          aria-hidden
          className="animate-grow-line absolute inset-x-0 bottom-0 h-1 bg-primary-500"
        />
      </header>

      <div className="page-container grid gap-2xl py-3xl lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-4xl">
        <div className="flex flex-col gap-2xl">
          {bio && (
            <ContentSection title="About">
              <p className="max-w-[65ch] type-body-lg break-words whitespace-pre-wrap text-secondary">
                {bio}
              </p>
            </ContentSection>
          )}
          {member.journey.length > 0 && (
            <ContentSection title="Journey">
              <MemberJourney
                entries={member.journey}
                alumniSince={isAlumni ? member.alumniSince : null}
                isAlumni={isAlumni}
              />
            </ContentSection>
          )}
          {member.positions.length > 0 && (
            <ContentSection title="Positions">
              <PositionHistory positions={member.positions} />
            </ContentSection>
          )}
          {member.participations.length > 0 && (
            <ContentSection title="Events">
              <ParticipationList participations={member.participations} />
            </ContentSection>
          )}
          {member.achievements.length > 0 && (
            <ContentSection title="Achievements">
              <AchievementListing achievements={member.achievements} />
            </ContentSection>
          )}
          {projects.length > 0 && (
            <ContentSection title="Projects">
              <ProjectListing projects={projects} />
            </ContentSection>
          )}
          {publications.length > 0 && (
            <ContentSection title="Publications">
              <PublicationListing publications={publications} />
            </ContentSection>
          )}
          {posts.length > 0 && (
            <ContentSection title="Posts">
              <PostListing posts={posts} />
            </ContentSection>
          )}
          {member.certificates.length > 0 && (
            <ContentSection title="Certificates">
              <CertificateListing certificates={member.certificates} />
            </ContentSection>
          )}
          {facts.length > 0 && (
            <ContentSection title="Membership">
              <dl className="flex flex-col">
                {facts.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid gap-x-lg gap-y-xs border-t border-border py-md sm:grid-cols-[14rem_minmax(0,1fr)]"
                  >
                    <dt className="type-small text-muted">{label}</dt>
                    <dd className="type-body break-words text-primary">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </ContentSection>
          )}
        </div>
        {reachable && (
          <ContentSection title="Get in touch">
            <ul className="flex flex-col gap-sm">
              {email && (
                <ContactLink href={`mailto:${email}`} icon={<Mail {...ICON} />}>
                  {email}
                </ContactLink>
              )}
              {phone && (
                <ContactLink
                  href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                  icon={<Phone {...ICON} />}
                >
                  {phone}
                </ContactLink>
              )}
              {links.map(({ type, url }) => (
                <ContactLink
                  key={url}
                  href={url}
                  external
                  icon={<ArrowUpRight {...ICON} />}
                >
                  {LINK_LABELS[type]}
                </ContactLink>
              ))}
            </ul>
          </ContentSection>
        )}
      </div>
    </article>
  );
}

const ICON = {
  'aria-hidden': true,
  strokeWidth: 1.5,
  className: 'size-5 shrink-0 text-secondary',
} as const;

function ContactLink({
  href,
  icon,
  external = false,
  children,
}: {
  href: string;
  icon: ReactNode;
  external?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external && {
          target: '_blank',
          // The address was typed by a member, so it earns no search credit from this site.
          rel: 'noopener noreferrer nofollow ugc',
        })}
        className={cn(
          CARD,
          CARD_LINK,
          'flex min-h-11 items-center gap-md px-md py-sm type-body font-medium text-primary',
        )}
      >
        {icon}
        <span className="min-w-0 break-words">{children}</span>
        {external && <span className="sr-only">(opens in a new tab)</span>}
      </a>
    </li>
  );
}
