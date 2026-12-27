'use client';

import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { useMemberFilters } from '../../hooks/use-members';
import { STATUS_LABELS } from '../../member-text';
import type { MemberQuery } from '../../types';

type Option = readonly [value: string, text: string];

/** Search, filters and sorting (ADM-03). */
export function MembersToolbar({
  query,
  onChange,
}: {
  query: MemberQuery;
  onChange: (change: Partial<MemberQuery>) => void;
}) {
  const { data } = useMemberFilters();
  const same = (values: string[] = []): Option[] =>
    values.map((value) => [value, value]);
  const choices: [
    name: 'status' | 'department' | 'batch' | 'view' | 'sort',
    label: string,
    options: Option[],
  ][] = [
    [
      'status',
      'Status',
      [['', 'Any status'], ...Object.entries(STATUS_LABELS)],
    ],
    [
      'department',
      'Department',
      [['', 'All departments'], ...same(data?.departments)],
    ],
    ['batch', 'Batch', [['', 'All batches'], ...same(data?.batches)]],
    [
      'view',
      'Show',
      [
        ['live', 'Current records'],
        ['removed', 'Removed records'],
      ],
    ],
    [
      'sort',
      'Sort by',
      [
        ['name_asc', 'Name, A to Z'],
        ['name_desc', 'Name, Z to A'],
        ['newest', 'Newest first'],
        ['oldest', 'Oldest first'],
      ],
    ],
  ];
  return (
    <div
      role="search"
      aria-label="Filter members"
      className={cn(CARD, 'grid gap-md p-md sm:grid-cols-2 xl:grid-cols-3')}
    >
      <div className="flex flex-col gap-xs">
        <Label htmlFor="members-search">Name, email or ID number</Label>
        <Input
          id="members-search"
          type="search"
          autoComplete="off"
          maxLength={100}
          value={query.search}
          onChange={(event) => onChange({ search: event.target.value })}
        />
      </div>
      {choices.map(([name, label, options]) => (
        <div key={name} className="flex flex-col gap-xs">
          <Label htmlFor={`members-${name}`}>{label}</Label>
          <NativeSelect
            id={`members-${name}`}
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
