import type { Contributor } from '@/features/members/types';
import { apiRequest } from '@/lib/api/server-client';
import type { Session } from './types';

/** The signed-in member as the first person of a new list. The form works without it too. */
export async function currentMember(
  accessToken: string,
): Promise<Contributor | undefined> {
  try {
    const { member } = await apiRequest<Session>('/me/session', {
      accessToken,
    });
    return { memberId: member.id, name: member.fullName };
  } catch {
    return undefined;
  }
}
