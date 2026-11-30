'use client';

import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { ROLE_FILTERS, SORTS } from '../roles';
import type { AccountRoleFilter, AccountSort } from '../types';

interface AccountsToolbarProps {
  search: string;
  role: AccountRoleFilter;
  sort: AccountSort;
  onSearchChange: (value: string) => void;
  onRoleChange: (value: AccountRoleFilter) => void;
  onSortChange: (value: AccountSort) => void;
}

/** Search, filter and sort for the accounts list (ADM-03). */
export function AccountsToolbar(props: AccountsToolbarProps) {
  return (
    <div
      role="search"
      className="grid grid-cols-1 gap-md sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-xs">
        <Label htmlFor="accounts-search">Search</Label>
        <div className="relative">
          <Search
            aria-hidden
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-md size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="accounts-search"
            type="search"
            placeholder="Name or email"
            autoComplete="off"
            value={props.search}
            onChange={(event) => props.onSearchChange(event.target.value)}
            className="pl-2xl"
          />
        </div>
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="accounts-role">Show</Label>
        <NativeSelect
          id="accounts-role"
          value={props.role}
          onChange={(event) =>
            props.onRoleChange(event.target.value as AccountRoleFilter)
          }
        >
          {ROLE_FILTERS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="accounts-sort">Sort by</Label>
        <NativeSelect
          id="accounts-sort"
          value={props.sort}
          onChange={(event) =>
            props.onSortChange(event.target.value as AccountSort)
          }
        >
          {SORTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}
