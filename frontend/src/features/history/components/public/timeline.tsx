import { Reveal } from '@/components/shared/reveal';
import { chipClassName } from '@/components/ui/chip';
import type { HistoryYear } from '../../types';
import { RecordLink, TimelineEntry } from './timeline-entry';

const yearId = (year: number) => `year-${year}`;

/** HIS-01, HIS-05: plain lists from the server, so it reads the same without any script. */
export function Timeline({ years }: { years: HistoryYear[] }) {
  return (
    <div className="flex flex-col gap-2xl">
      {years.length > 2 && (
        <nav aria-label="Jump to a year">
          <ul className="flex flex-wrap gap-sm">
            {years.map(({ year }) => (
              <li key={year}>
                <a
                  href={`#${yearId(year)}`}
                  className={chipClassName(false, 'tabular-nums')}
                >
                  {year}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <ol className="flex flex-col">
        {years.map((year) => (
          <Year key={year.year} {...year} />
        ))}
      </ol>
    </div>
  );
}

function Year({ year, sessions, entries }: HistoryYear) {
  return (
    <li className="grid grid-cols-1 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-xl">
      <h2
        id={yearId(year)}
        className="scroll-mt-24 pb-lg type-display text-primary tabular-nums lg:sticky lg:top-24 lg:self-start"
      >
        {year}
      </h2>
      <div className="relative ml-md pb-3xl lg:ml-0">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-px bg-border"
        />
        <span
          aria-hidden
          className="timeline-line absolute inset-y-0 left-0 w-0.5 -translate-x-px bg-primary-500"
        />
        <div className="flex flex-col gap-xl">
          {sessions.length > 0 && (
            <Reveal className="relative pl-2xl">
              <span
                aria-hidden
                className="absolute top-1/2 left-0 size-4 -translate-1/2 rounded-pill border-2 border-primary-500 bg-page"
              />
              <div className="flex flex-wrap items-center gap-sm">
                <p className="type-body text-secondary">
                  A new committee takes over
                </p>
                {sessions.map((name) => (
                  <RecordLink
                    key={name}
                    link={{
                      kind: 'SESSION',
                      title: name,
                      key: name,
                      member: null,
                    }}
                  />
                ))}
              </div>
            </Reveal>
          )}
          {entries.length > 0 && (
            <ol className="flex flex-col gap-xl">
              {entries.map((entry) => (
                <TimelineEntry key={entry.id} entry={entry} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </li>
  );
}
