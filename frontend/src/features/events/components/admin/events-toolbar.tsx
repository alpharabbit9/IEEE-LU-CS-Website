'use client';

import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { useEventCategories } from '../../hooks/use-events';
import type { EventQuery } from '../../types';
import { EVENT_STATUS_LABELS } from '../event-status-badge';

type Option = readonly [value: string, text: string];

/** Search, filters and sorting (ADM-03). */
export function EventsToolbar({
  query,
  onChange,
}: {
  query: EventQuery;
  onChange: (change: Partial<EventQuery>) => void;
}) {
  const { data: categories = [] } = useEventCategories();
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 12 }, (_, back) =>
    String(thisYear + 1 - back),
  );
  const choices: [
    name: 'status' | 'categoryId' | 'year' | 'view' | 'sort',
    label: string,
    options: Option[],
  ][] = [
    [
      'status',
      'Status',
      [['', 'Any status'], ...Object.entries(EVENT_STATUS_LABELS)],
    ],
    [
      'categoryId',
      'Category',
      [
        ['', 'All categories'],
        ...categories.map(({ id, name }) => [id, name] as const),
      ],
    ],
    [
      'year',
      'Year',
      [['', 'Any year'], ...years.map((year) => [year, year] as const)],
    ],
    [
      'view',
      'Show',
      [
        ['live', 'Drafts and published'],
        ['draft', 'Drafts'],
        ['published', 'Published'],
        ['archived', 'Archived'],
      ],
    ],
    [
      'sort',
      'Sort by',
      [
        ['start_desc', 'Date, latest first'],
        ['start_asc', 'Date, earliest first'],
        ['title', 'Title'],
        ['newest', 'Recently added'],
      ],
    ],
  ];
  return (
    <div
      role="search"
      aria-label="Filter events"
      className={cn(CARD, 'grid gap-md p-md sm:grid-cols-2 xl:grid-cols-3')}
    >
      <div className="flex flex-col gap-xs">
        <Label htmlFor="events-search">Title or venue</Label>
        <Input
          id="events-search"
          type="search"
          autoComplete="off"
          maxLength={100}
          value={query.search}
          onChange={(event) => onChange({ search: event.target.value })}
        />
      </div>
      {choices.map(([name, label, options]) => (
        <div key={name} className="flex flex-col gap-xs">
          <Label htmlFor={`events-${name}`}>{label}</Label>
          <NativeSelect
            id={`events-${name}`}
            value={query[name]}
            onChange={(event) => onChange({ [name]: event.target.value })}
          >
            {options.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </NativeSelect>
        </div>
      ))}
    </div>
  );
}
