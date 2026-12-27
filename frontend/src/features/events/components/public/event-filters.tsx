import { SlidersHorizontal } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { chipClassName } from '@/components/ui/chip';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
import { eventsHref, type PublicEventQuery } from '../../public-events';
import type { EventFilters as Filters } from '../../types';
import { EVENT_STATUS_LABELS } from '../event-status-badge';

const TABS = [
  ['', 'All events'],
  ['UPCOMING', EVENT_STATUS_LABELS.UPCOMING],
  ['ONGOING', EVENT_STATUS_LABELS.ONGOING],
  ['COMPLETED', EVENT_STATUS_LABELS.COMPLETED],
] as const;

/** EVT-01, EVT-02, EVT-06: links and a plain GET form, so every view has its own address. */
export function EventFilters({
  query,
  filters,
}: {
  query: PublicEventQuery;
  filters: Filters;
}) {
  const { status, year, category } = query;
  return (
    <div
      className={cn(
        CARD,
        'relative z-10 -mt-2xl flex flex-col gap-lg p-lg shadow-md lg:flex-row lg:items-end lg:justify-between',
      )}
    >
      <nav aria-label="Events by status">
        <ul className="flex flex-wrap gap-sm">
          {TABS.map(([value, label]) => (
            <li key={label}>
              <Link
                href={eventsHref({ status: value, year, category })}
                aria-current={status === value ? 'page' : undefined}
                className={chipClassName(status === value)}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Form
        action="/events"
        aria-label="Filter events"
        role="search"
        key={JSON.stringify(query)}
        className="grid items-end gap-md sm:grid-cols-[1fr_1fr_auto]"
      >
        {status && (
          <input type="hidden" name="status" value={status.toLowerCase()} />
        )}
        <div className="flex flex-col gap-xs">
          <Label htmlFor="year">Year</Label>
          <NativeSelect id="year" name="year" defaultValue={year}>
            <option value="">Any year</option>
            {filters.years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="category">Category</Label>
          <NativeSelect id="category" name="category" defaultValue={category}>
            <option value="">All categories</option>
            {filters.categories.map(({ slug, name }) => (
              <option key={slug} value={slug}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-center gap-md">
          <Button type="submit" variant="secondary" className="flex-1">
            <SlidersHorizontal
              aria-hidden
              strokeWidth={1.5}
              className="size-5"
            />
            Filter
          </Button>
          {(year || category) && (
            <TextLink href={eventsHref({ status })}>Clear</TextLink>
          )}
        </div>
      </Form>
    </div>
  );
}
