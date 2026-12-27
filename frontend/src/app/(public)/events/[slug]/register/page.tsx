import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { PageHero } from '@/components/shared/page-hero';
import { CARD } from '@/components/ui/card';
import { TextLink } from '@/components/ui/text-link';
import { RegistrationForm } from '@/features/events/components/public/registration-form';
import { getPublicEvent } from '@/features/events/public-events';
import type { RegistrationValues } from '@/features/events/registration-form';
import type { MyProfile } from '@/features/members/types';
import { apiRequest } from '@/lib/api/server-client';
import { getAccessToken } from '@/lib/auth/session';
import { eventWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';

type Props = PageProps<'/events/[slug]/register'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getPublicEvent((await params).slug);
  return {
    title: `Register${typeof event === 'string' ? '' : ` for ${event.title}`}`,
    robots: { index: false, follow: true },
  };
}

/** EVT-15. Without a session, or when the profile cannot be read, the form simply starts empty. */
async function readPrefill(): Promise<Partial<RegistrationValues> | null> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return null;
    const profile = await apiRequest<MyProfile>('/me/profile', { accessToken });
    return {
      name: profile.fullName,
      email: profile.email ?? '',
      studentId: profile.studentId ?? '',
      department: profile.department ?? '',
      batch: profile.batch ?? '',
      phone: profile.phone ?? '',
    };
  } catch {
    return null;
  }
}

/** EVT-11, EVT-13..16. */
export default async function RegisterForEventPage({ params }: Props) {
  const { slug } = await params;
  const [event, prefill] = await Promise.all([
    getPublicEvent(slug),
    readPrefill(),
  ]);
  if (event === 'missing') notFound();
  if (event === 'unavailable') {
    return (
      <LoadProblem>
        This event could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  if (!event.registration) notFound();
  const when = eventWhen(event.startAt, event.endAt);
  const place = [event.venue, event.isOnline && 'Online']
    .filter(Boolean)
    .join(' and ');
  return (
    <>
      <PageHero
        title={`Register for ${event.title}`}
        lead={`${when.date}, ${when.time}${place ? ` · ${place}` : ''}`}
        motif="route"
      />
      <div className="page-container flex max-w-200 flex-col gap-lg py-3xl lg:py-4xl">
        <TextLink href={`/events/${slug}`}>About this event</TextLink>
        <section
          aria-label="Registration form"
          className={cn(
            CARD,
            'relative overflow-hidden border-t-4 border-t-primary-500 p-lg shadow-md lg:p-xl',
          )}
        >
          <RegistrationForm
            slug={slug}
            title={event.title}
            registration={event.registration}
            prefill={prefill}
          />
        </section>
        {!prefill && event.registration.status === 'OPEN' && (
          <p className="type-small text-secondary">
            Are you a member?{' '}
            <Link
              href={`/login?next=/events/${slug}/register`}
              className="font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
            >
              Sign in
            </Link>{' '}
            and the form is filled in for you.
          </p>
        )}
      </div>
    </>
  );
}
