'use client';

import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { ACTION_OPTIONS, ENTITY_OPTIONS } from '../labels';
import type { AuditFilters as Filters } from '../types';

interface AuditFiltersProps {
  filters: Filters;
  onChange: (change: Partial<Filters>) => void;
  onClear: () => void;
}

const isEmpty = (filters: Filters) => Object.values(filters).every((v) => !v);

/** Who, what kind of change, which records, and a date range (plan.md Phase 07). */
export function AuditFilters({
  filters,
  onChange,
  onClear,
}: AuditFiltersProps) {
  return (
    <div
      role="search"
      aria-label="Filter the activity log"
      className={cn(
        CARD,
        'grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto] xl:items-end p-md',
      )}
    >
      <div className="flex flex-col gap-xs">
        <Label htmlFor="audit-actor">Who</Label>
        <div className="relative">
          <Search
            aria-hidden
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-md size-4 -translate-y-1/2 text-muted"
          />
          <Input
            id="audit-actor"
            type="search"
            placeholder="Name or email"
            autoComplete="off"
            value={filters.actor}
            onChange={(event) => onChange({ actor: event.target.value })}
            className="pl-2xl"
          />
        </div>
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="audit-action">What happened</Label>
        <NativeSelect
          id="audit-action"
          value={filters.action}
          onChange={(event) => onChange({ action: event.target.value })}
        >
          <option value="">Anything</option>
          {ACTION_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="audit-entity">Records</Label>
        <NativeSelect
          id="audit-entity"
          value={filters.entityType}
          onChange={(event) => onChange({ entityType: event.target.value })}
        >
          <option value="">All records</option>
          {ENTITY_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="audit-from">From</Label>
        <Input
          id="audit-from"
          type="date"
          value={filters.from}
          max={filters.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
        />
      </div>
      <div className="flex flex-col gap-xs">
        <Label htmlFor="audit-to">To</Label>
        <Input
          id="audit-to"
          type="date"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
        />
      </div>
      <Button
        variant="ghost"
        onClick={onClear}
        disabled={isEmpty(filters)}
        className="self-end"
      >
        Clear filters
      </Button>
    </div>
  );
}
