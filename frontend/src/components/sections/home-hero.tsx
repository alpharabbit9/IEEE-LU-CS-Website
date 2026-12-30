import Link from 'next/link';
import { type CSSProperties, Fragment } from 'react';
import { PathField } from '@/components/path-field/path-field';
import { buttonClassName } from '@/components/ui/button';

const HEADLINE = 'Build software with other students at Leading University';
const WORDS = HEADLINE.split(' ');

/**
 * HOME-01: what the chapter does, and one way in, always orange. The line from the logo leads to it.
 */
export function HomeHero({ chapterName }: { chapterName: string }) {
  return (
    <PathField
      action={
        <Link
          href="/join"
          data-path-end
          data-path-around
          className={buttonClassName(
            'primary',
            'min-h-14 px-md type-h4 focus-visible:outline-offset-4 sm:px-lg lg:min-h-16 lg:px-2xl lg:type-h3',
          )}
        >
          Apply to join
        </Link>
      }
    >
      <div className="flex flex-col items-start gap-lg">
        <div className="enter-headline relative">
          <h1
            data-path-around="text"
            className="fade-under-bar pointer-events-auto cursor-default type-hero text-balance"
          >
            {WORDS.map((word, index) => (
              <Fragment key={word}>
                {index > 0 && ' '}
                <span className="transition-colors duration-fast hover:text-primary-500">
                  {word}
                </span>
              </Fragment>
            ))}
          </h1>
          {/* The same words as outlines, drawn before the real ones fill them. */}
          <div
            aria-hidden
            className="enter-outline type-hero text-balance select-none"
          >
            {WORDS.map((word, index) => (
              <Fragment key={word}>
                {index > 0 && ' '}
                <span
                  style={
                    {
                      '--before': WORDS.slice(0, index).join('').length,
                      '--letters': word.length,
                    } as CSSProperties
                  }
                >
                  {word}
                </span>
              </Fragment>
            ))}
          </div>
        </div>
        <div className="enter-last">
          <p
            data-path-around="text"
            className="fade-under-bar max-w-[48ch] type-body-lg text-pretty"
          >
            The {chapterName} runs workshops, hackathons, contests and research
            groups.
          </p>
        </div>
      </div>
    </PathField>
  );
}
