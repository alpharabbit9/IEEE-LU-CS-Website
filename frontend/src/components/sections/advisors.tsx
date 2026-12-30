import Image from 'next/image';
import { Reveal } from '@/components/shared/reveal';
import { DrawnQuote } from './drawn-quote';

/** Names and messages are placeholders. Replace them before the site goes live. */
const ADVISORS = [
  {
    role: 'Advisor',
    name: "Advisor's name",
    message:
      "The advisor's message goes here: three or four lines, in their own words, about the chapter and its students.",
    photo: '/assets/advisors/advisor.webp',
    /** The cursor that makes the card with their words. */
    by: 'designer',
  },
  {
    role: 'Co-advisor',
    name: "Co-advisor's name",
    message:
      "The co-advisor's message goes here: three or four lines, in their own words, about the chapter and its students.",
    photo: '/assets/advisors/co-advisor.webp',
    by: 'developer',
  },
];

/** The two advisors in the middle, each with their words on a small card at the outer side. */
export function Advisors() {
  return (
    <section className="page-container flex flex-col items-center gap-xl overflow-x-clip">
      <h2 className="quiet type-display text-primary">Our advisors</h2>
      <ul className="quiet grid w-full max-w-88 gap-2xl sm:max-w-192 sm:grid-cols-2 sm:gap-xl xl:max-w-324">
        {ADVISORS.map(({ role, name, message, photo, by }, index) => (
          <li
            key={role}
            className="flex flex-col gap-lg xl:flex-row xl:items-center xl:gap-xl xl:first:flex-row-reverse"
          >
            <Reveal index={index} className="group xl:w-3/5 xl:shrink-0">
              <figure className="relative flex aspect-3/4 flex-col justify-end overflow-hidden rounded-2xl border border-border ember shadow-lg">
                <Image
                  src={photo}
                  alt={`Portrait of the chapter's ${role.toLowerCase()}`}
                  fill
                  sizes="(min-width: 40rem) 23rem, 90vw"
                  className="object-cover transition-[scale] duration-slow ease-out motion-safe:group-hover:scale-103"
                />
                <figcaption className="relative scrim-ember px-lg pt-4xl pb-lg text-center">
                  <h3 className="type-h2 text-primary">{name}</h3>
                  <p className="type-body-lg text-secondary">{role}</p>
                </figcaption>
              </figure>
            </Reveal>
            <div className="xl:min-w-0 xl:flex-1">
              <DrawnQuote text={message} by={by} delay={index * 500} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
