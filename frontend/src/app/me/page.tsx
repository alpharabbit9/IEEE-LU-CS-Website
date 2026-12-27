import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHeader } from '@/components/shared/page-header';
import { TextLink } from '@/components/ui/text-link';
import { MyProfileView } from '@/features/members/components/me/my-profile-view';
import type { MyProfile } from '@/features/members/types';
import { ApiError } from '@/lib/api/api-error';
import { apiRequest } from '@/lib/api/server-client';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'My profile',
  robots: { index: false, follow: false },
};

/** MEM-19, MEM-20. `proxy.ts` already sends signed-out visitors to /login. */
export default async function MyProfilePage() {
  const accessToken = await getAccessToken();
  if (!accessToken) redirect('/login?next=/me');
  let profile: MyProfile;
  try {
    profile = await apiRequest<MyProfile>('/me/profile', { accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect('/login?next=/me');
    }
    return (
      <LoadProblem>
        Your profile could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return (
    <div className="animate-enter page-container flex flex-col gap-lg py-xl lg:py-2xl">
      <PageHeader title="My profile">
        {profile.hasPublicProfile ? (
          <>
            This is what your{' '}
            <TextLink href={`/members/${profile.slug}`}>
              public profile
            </TextLink>{' '}
            shows.
          </>
        ) : (
          'Your public profile is closed while your membership is inactive.'
        )}
      </PageHeader>
      <MyProfileView profile={profile} />
    </div>
  );
}
