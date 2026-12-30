import { getPublicMember } from '@/features/members/public-members';
import type { MemberLink } from '@/features/members/types';
import { getCommittee } from './public-committee';
import type { CommitteeMember } from './types';

/** How many of the committee Home shows. */
const MAX = 4;

export interface TeamCard extends CommitteeMember {
  /** What the member shows on their own public profile, and nothing else (PRIV-05). */
  links: MemberLink[];
}

export interface TeamCards {
  session: string | null;
  members: TeamCard[];
}

/** The first people of the current committee with their links. Null when it cannot be reached. */
export async function getTeamCards(): Promise<TeamCards | null> {
  const committee = await getCommittee();
  if (typeof committee === 'string') return null;
  const members = await Promise.all(
    committee.members.slice(0, MAX).map(async (member) => {
      const profile = member.slug ? await getPublicMember(member.slug) : null;
      return {
        ...member,
        links: profile && typeof profile === 'object' ? profile.links : [],
      };
    }),
  );
  return { session: committee.session, members };
}
