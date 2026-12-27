import type { CSSProperties, ReactNode } from 'react';
import { Reveal } from '@/components/shared/reveal';
import { RichText } from '@/components/shared/rich-text';
import { cn } from '@/lib/utils';
import type { AboutContent } from '../types';
import { ActivityCards } from './activity-cards';

/** On the orange panel the accent would vanish into the fill, so marks use the panel's own ink. */
const INK_ACCENT = { '--rich-text-accent': 'currentColor' } as CSSProperties;

/**
 * The About page below its hero (ABT-01..03), also used as the editor's preview. A section
 * without content is left out entirely, so a half-written page never shows an empty box.
 */
export function AboutSections({ content }: { content: AboutContent }) {
  const { intro, affiliation, university, mission, vision, objectives } =
    content;
  const belonging = [
    { title: 'IEEE Computer Society', html: affiliation },
    { title: 'Leading University', html: university },
  ].filter((item) => item.html !== null);

  return (
    <div className="page-container flex flex-col gap-3xl py-3xl lg:gap-4xl lg:py-4xl">
      {intro && (
        <SplitSection title="Who we are">
          <RichText html={intro} className="type-body-lg text-primary" />
        </SplitSection>
      )}

      {belonging.length > 0 && (
        <SplitSection title="Where we belong">
          <div className="flex flex-col divide-y divide-border">
            {belonging.map(({ title, html }, index) => (
              <Reveal
                key={title}
                index={index}
                className="flex flex-col gap-sm py-lg first:pt-0 last:pb-0"
              >
                <h3 className="type-h3 text-primary">{title}</h3>
                <RichText
                  html={html ?? ''}
                  className="type-body text-secondary"
                />
              </Reveal>
            ))}
          </div>
        </SplitSection>
      )}

      {(mission || vision) && (
        <div
          className={cn('grid gap-lg', mission && vision && 'lg:grid-cols-2')}
        >
          {mission && (
            <Reveal className="flex">
              <section
                className="flex flex-1 flex-col gap-md rounded-lg bg-primary-500 p-xl text-on-primary lg:p-2xl"
                style={INK_ACCENT}
              >
                <h2 className="type-h2">Our mission</h2>
                <RichText html={mission} className="type-body-lg" />
              </section>
            </Reveal>
          )}
          {vision && (
            <Reveal index={1} className="flex">
              <section className="inverse-surface flex flex-1 flex-col gap-md rounded-lg p-xl lg:p-2xl">
                <h2 className="type-h2">Our vision</h2>
                <RichText html={vision} className="type-body-lg" />
              </section>
            </Reveal>
          )}
        </div>
      )}

      {objectives && (
        <SplitSection title="Our objectives">
          <RichText html={objectives} className="type-body-lg text-primary" />
        </SplitSection>
      )}

      <section className="flex flex-col gap-xl">
        <h2 className="type-h1 text-balance text-primary">What we do</h2>
        <ActivityCards activities={content.activities} />
      </section>
    </div>
  );
}

/** Heading on the left that stays in view while its text scrolls past; stacked on small screens. */
function SplitSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-lg lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-2xl">
      <h2 className="type-h1 text-balance text-primary lg:sticky lg:top-xl lg:self-start">
        {title}
      </h2>
      <Reveal className="max-w-[65ch]">{children}</Reveal>
    </section>
  );
}
