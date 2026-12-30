import Link from 'next/link';
import { Reveal } from '@/components/shared/reveal';
import { buttonClassName } from '@/components/ui/button';
import { MemberAvatar } from '@/features/members/components/member-avatar';
import type { LinkType } from '@/features/members/types';
import type { TeamCard, TeamCards } from '@/features/organization/team-cards';
import { cn } from '@/lib/utils';

/** Left to right. The marks belong to their owners; lucide has no brand icons. */
const PROFILES: { type: LinkType; label: string; mark: string }[] = [
  {
    type: 'FACEBOOK',
    label: 'Facebook',
    mark: 'M13.8 22v-8.6h2.9l.5-3.6h-3.4V7.6c0-1 .4-1.8 1.9-1.8h1.7V2.6C16.9 2.5 16 2.4 15 2.4c-3 0-4.9 1.8-4.9 4.9v2.5H7v3.600h3.100V22Z',
  },
  {
    type: 'LINKEDIN',
    label: 'LinkedIn',
    mark: 'M4 9h3.5v11H4V9Zm1.75-5a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM9.5 9h3.3v1.6c.5-1 1.7-1.9 3.4-1.9 3 0 3.8 1.9 3.8 4.8V20h-3.5v-5.8c0-1.4-.2-2.5-1.7-2.5s-1.8 1.2-1.8 2.5V20H9.5V9Z',
  },
  {
    type: 'GITHUB',
    label: 'GitHub',
    mark: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
];

/** HOME-06: the first people of the current committee in one row. Without a committee it is not there. */
export function TeamPreview({ team }: { team: TeamCards }) {
  const { members, session } = team;
  if (members.length === 0) return null;
  return (
    <section className="page-container flex flex-col items-center gap-xl">
      <div className="quiet flex flex-col gap-xs text-center">
        <h2 className="type-display text-primary">Our team</h2>
        <p className="type-body-lg text-secondary">
          The committee of {session}
        </p>
      </div>
      <ul className="quiet grid w-full max-w-324 grid-cols-2 gap-md lg:grid-cols-4 lg:gap-xl">
        {members.map((member, index) => (
          <Reveal as="li" key={`${member.name}-${member.title}`} index={index}>
            <Person member={member} />
          </Reveal>
        ))}
      </ul>
      <Link
        href="/team"
        className={buttonClassName('secondary', 'min-h-12 px-lg shadow-sm')}
      >
        Everyone on the committee
      </Link>
    </section>
  );
}

/**
 * An advisor's card with more to it: the name moves up and the member's profiles rise from under it
 * (`rise`, motion.css). The card itself leads to their page here.
 */
function Person({ member }: { member: TeamCard }) {
  const { name, slug, photoUrl, title, links } = member;
  const profiles = PROFILES.flatMap((profile) => {
    const url = links.find(({ type }) => type === profile.type)?.url;
    return url ? [{ ...profile, url }] : [];
  });

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col justify-end overflow-clip rounded-2xl border border-border ember pt-[80%] shadow-lg sm:aspect-3/4 sm:h-auto sm:pt-0',
        profiles.length > 0 && 'rise',
      )}
    >
      <MemberAvatar
        name={name}
        photoUrl={photoUrl}
        sizes="(min-width: 64rem) 19rem, 46vw"
        className="absolute inset-x-0 top-0 aspect-square type-display max-sm:mask-b-from-65% sm:bottom-0 sm:aspect-auto sm:pb-3xl transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-103"
      />
      <div className="rise-foot relative flex flex-col items-center scrim-ember px-sm pt-xl pb-md max-sm:flex-1 text-center sm:pt-3xl sm:pb-lg">
        <h3 className="type-h3 break-words text-primary sm:type-h2">
          {slug ? (
            <Link
              href={`/members/${slug}`}
              className="after:absolute after:inset-x-0 after:bottom-0 after:h-dvh"
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </h3>
        <p className="type-body text-secondary sm:type-body-lg">{title}</p>
        {profiles.length > 0 && (
          <ul className="flex gap-sm pt-md max-sm:mt-auto">
            {profiles.map(({ type, label, mark, url }) => (
              <li key={type} className="rise-ball">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${name} on ${label}`}
                  className="relative flex size-11 items-center justify-center rounded-full bg-current text-inverse shadow-md transition-[background-color] duration-fast hover:bg-primary-500"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="size-5 fill-current text-on-primary"
                  >
                    <path d={mark} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
