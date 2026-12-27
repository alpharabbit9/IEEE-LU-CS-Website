import { CARD } from '@/components/ui/card';
import { pageMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';
import { PageHero } from '@/components/shared/page-hero';
import { JoinForm } from '@/features/applications/components/join-form';
import { CHAPTER_NAME } from '@/lib/site';
import { cn } from '@/lib/utils';

const LEAD =
  'Tell us who you are and what interests you. We read every application.';

export const metadata = pageMetadata({
  path: '/join',
  title: 'Join us',
  description: `Apply to join the ${CHAPTER_NAME}.`,
});

/** What really happens, in order (APP-02..04). */
const STEPS = [
  {
    title: 'You apply',
    text: 'Fill in the form. We confirm by email that it arrived.',
  },
  {
    title: 'We review it',
    text: 'The chapter’s administrators read your application.',
  },
  {
    title: 'You hear from us',
    text: 'If you are accepted, a second email invites you to set a password for your member account.',
  },
];

/** APP-01. */
export default function JoinPage() {
  return (
    <>
      <PageHero title="Join the chapter" lead={LEAD} motif="mesh" />
      <div className="page-container grid gap-2xl py-3xl lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:py-4xl">
        <section className="flex flex-col gap-lg lg:sticky lg:top-xl lg:self-start">
          <h2 className="type-h2 text-primary">How it works</h2>
          <ol className="flex flex-col">
            {STEPS.map(({ title, text }, index) => (
              <li
                key={title}
                className="group relative flex gap-md pb-lg last:pb-0"
              >
                <span
                  aria-hidden
                  className="absolute top-10 bottom-0 left-5 w-px bg-border-strong group-last:hidden"
                />
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-primary-500 type-h4 text-on-primary"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-xs pt-xs">
                  <h3 className="type-h4 text-primary">{title}</h3>
                  <p className="type-body text-pretty text-secondary">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="border-t border-border pt-md type-small text-secondary">
            Already on the club roster?{' '}
            <Link
              href="/register"
              className="font-medium text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2"
            >
              Create your account
            </Link>{' '}
            instead.
          </p>
        </section>
        <section
          aria-label="Application form"
          className={cn(
            CARD,
            'relative overflow-hidden p-lg shadow-md lg:p-xl',
          )}
        >
          <JoinForm />
        </section>
      </div>
    </>
  );
}
