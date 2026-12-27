import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LoadProblem } from '@/components/shared/load-problem';
import { EventDetail } from '@/features/events/components/public/event-detail';
import { pageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/lib/seo/json-ld';
import { eventJsonLd } from '@/lib/seo/schema';
import { getPublicEvent } from '@/features/events/public-events';

type Props = PageProps<'/events/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getPublicEvent((await params).slug);
  if (typeof event === 'string') {
    return { title: 'Event' };
  }
  return pageMetadata({
    path: `/events/${event.slug}`,
    image: `/og/events/${event.slug}`,
    title: event.title,
    description:
      event.summary ??
      `${event.title}: an event of the IEEE Computer Society Leading University Student Branch Chapter.`,
  });
}

/** EVT-07, EVT-08, EVT-10. */
export default async function EventPage({ params }: Props) {
  const event = await getPublicEvent((await params).slug);
  if (event === 'missing') notFound();
  if (event === 'unavailable') {
    return (
      <LoadProblem>
        This event could not be loaded. Please try again in a moment.
      </LoadProblem>
    );
  }
  return (
    <>
      <JsonLd data={eventJsonLd(event)} />
      <EventDetail event={event} />
    </>
  );
}
