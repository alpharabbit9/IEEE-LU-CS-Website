'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { GROUPS, TYPE_LABELS } from '../partner-text';
import type { PartnerFilters, PartnerGroup } from '../types';

interface PartnersToolbarProps {
  group: PartnerGroup;
  filters: PartnerFilters;
  onChange: (change: Partial<PartnerFilters>) => void;
}

interface Choice {
  name: 'type' | 'status' | 'sort';
  label: string;
  options: readonly (readonly [value: string, text: string])[];
}

const STATUS: Choice = {
  name: 'status',
  label: 'Status',
  options: [
    ['', 'Current and past'],
    ['current', 'Current'],
    ['past', 'Past'],
    ['removed', 'Removed'],
  ],
};

const SORT: Choice = {
  name: 'sort',
  label: 'Sort by',
  options: [
    ['order', 'Order on the website'],
    ['name', 'Name'],
    ['newest', 'Newest first'],
  ],
};

/** Search, filters and sorting (ADM-03). */
export function PartnersToolbar({
  group,
  filters,
  onChange,
}: PartnersToolbarProps) {
  const { title, types } = GROUPS[group];
  const type: Choice = {
    name: 'type',
    label: 'Type',
    options: [
      ['', 'All types'],
      ...types.map((value) => [value, TYPE_LABELS[value]] as const),
    ],
  };
  const choices = types.length > 1 ? [type, STATUS, SORT] : [STATUS, SORT];

  return (
    <div
      role="search"
      aria-label={`Filter ${title.toLowerCase()}`}
      className={cn(
        'grid gap-md sm:grid-cols-2',
        types.length > 1 ? 'xl:grid-cols-4' : 'xl:grid-cols-3',
      )}
    >
      <div className="flex flex-col gap-xs">
        <Label htmlFor="partners-search">Name</Label>
        <div className="relative">
          <Search
            aria-hidden
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-md size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="partners-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
            className="pl-2xl"
          />
        </div>
      </div>
      {choices.map(({ name, label, options }) => (
        <div key={name} className="flex flex-col gap-xs">
          <Label htmlFor={`partners-${name}`}>{label}</Label>
          <NativeSelect
            id={`partners-${name}`}
            value={filters[name]}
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
