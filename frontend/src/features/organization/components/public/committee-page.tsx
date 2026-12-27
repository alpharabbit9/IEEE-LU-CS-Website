import { Users } from 'lucide-react';
import Link from 'next/link';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHero } from '@/components/shared/page-hero';
import { chipClassName } from '@/components/ui/chip';
import { buttonClassName } from '@/components/ui/button';
import { TextLink } from '@/components/ui/text-link';

import type { Committee } from '../../types';
import { CommitteeMembers } from './committee-members';

/** `/team` and `/team/[session]` (MEM-04). */
export function CommitteePage({ committee }: { committee: Committee }) {
  const { session, isCurrent, members, sessions } = committee;
  return (
    <>
      <PageHero
        title={isCurrent || !session ? 'Our team' : `Committee ${session}`}
        lead={
          isCurrent && session
            ? `The committee of ${session}, who plan the events and keep the chapter running.`
            : session
              ? 'The people who ran the chapter in this session.'
              : 'The people who plan the events and keep the chapter running.'
        }
        motif="tree"
      />
      <div className="page-container flex flex-col gap-2xl py-3xl lg:py-4xl">
        {sessions.length > 1 && (
          <nav aria-label="Committees by session">
            <ul className="flex flex-wrap gap-sm">
              {sessions.map((name) => {
                const isShown = name === session;
                return (
                  <li key={name}>
                    <Link
                      href={`/team/${name}`}
                      aria-current={isShown ? 'page' : undefined}
                      className={chipClassName(isShown, 'tabular-nums')}
                    >
                      {name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
        {members.length > 0 ? (
          <CommitteeMembers members={members} />
        ) : (
          <EmptyList icon={Users}>
            The committee will be shown here once it is formed.
          </EmptyList>
        )}
        <div className="flex flex-wrap items-center justify-between gap-md border-t border-border pt-lg">
          <p className="type-body text-secondary">
            Looking for someone from an earlier year?{' '}
            <TextLink href="/alumni">Meet the alumni</TextLink>
          </p>
          <Link href="/members" className={buttonClassName('secondary')}>
            All members
          </Link>
        </div>
      </div>
    </>
  );
}
