import { CARD } from '@/components/ui/card';
import { pageMetadata } from '@/lib/seo/metadata';
import { PageHero } from '@/components/shared/page-hero';
import { Reveal } from '@/components/shared/reveal';
import { ContactDetails } from '@/features/contact/components/contact-details';
import { ContactForm } from '@/features/contact/components/contact-form';
import { PlaceMap } from '@/features/contact/components/place-map';
import { chapterContact } from '@/features/settings/chapter-contact';
import { getPublicSettings } from '@/features/settings/public-site';
import { cn } from '@/lib/utils';

const LEAD =
  'Questions, ideas or an invitation: write to us and we will answer by email.';

export const metadata = pageMetadata({
  path: '/contact',
  title: 'Contact',
  description: LEAD,
});

/** CON-01, CON-02, CON-03. */
export default async function ContactPage() {
  const contact = chapterContact(await getPublicSettings());
  const { email, university, place, social } = contact;
  const hasDetails = Boolean(email || university || place || social.length);

  return (
    <>
      <PageHero title="Contact us" lead={LEAD} motif="signal" />
      <div className="page-container flex flex-col gap-3xl py-3xl lg:py-4xl">
        <div
          className={cn(
            'grid gap-2xl',
            hasDetails && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]',
          )}
        >
          {hasDetails && (
            <section className="flex flex-col gap-lg">
              <h2 className="type-h2 text-primary">Reach us directly</h2>
              <ContactDetails contact={contact} />
            </section>
          )}
          <section
            className={cn(
              CARD,
              'relative flex max-w-200 flex-col gap-lg overflow-hidden p-lg shadow-md lg:p-xl',
            )}
          >
            <h2 className="type-h2 text-primary">Send a message</h2>
            <ContactForm />
          </section>
        </div>
        {place && (
          <Reveal as="section" className="flex flex-col gap-lg">
            <h2 className="type-h2 text-primary">Find us</h2>
            <PlaceMap place={place} />
          </Reveal>
        )}
      </div>
    </>
  );
}
