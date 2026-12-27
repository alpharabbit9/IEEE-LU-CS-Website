'use client';

import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useCertifiableEvents } from '../../hooks/use-certificates';
import type { CertifiableEvent } from '../../types';

export function EventStep({
  chosen,
  onChoose,
  onNext,
}: {
  chosen: CertifiableEvent | null;
  onChoose: (event: CertifiableEvent) => void;
  onNext: () => void;
}) {
  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim());
  const { data, isPending, isError } = useCertifiableEvents(search);
  return (
    <>
      <div className="flex max-w-120 flex-col gap-xs">
        <Label htmlFor="wizard-search">Search events</Label>
        <Input
          id="wizard-search"
          type="search"
          autoComplete="off"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      {isPending && <Skeleton className="h-40 w-full" />}
      {isError && (
        <Alert variant="error">
          We could not load the events. Try again in a moment.
        </Alert>
      )}
      {data?.length === 0 && (
        <p className="type-body text-muted">
          {search
            ? 'No event matches.'
            : 'No event has members on record yet. Confirm who took part first.'}
        </p>
      )}
      {data && data.length > 0 && (
        <fieldset className="flex max-h-120 flex-col gap-sm overflow-y-auto overscroll-contain">
          <legend className="sr-only">Events with members on record</legend>
          {data.map((event) => (
            <label
              key={event.id}
              className="flex cursor-pointer items-center gap-md rounded-sm border border-border bg-surface-card px-md py-sm type-body text-primary transition-colors duration-fast hover:border-border-strong has-checked:border-primary-500 has-checked:bg-primary-50 has-checked:text-on-primary"
            >
              <input
                type="radio"
                name="event"
                checked={chosen?.id === event.id}
                onChange={() => onChoose(event)}
                className="size-4 shrink-0 accent-primary-500"
              />
              <span className="min-w-0 break-words">{event.title}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div>
        <Button disabled={!chosen} onClick={onNext}>
          Next: people
        </Button>
      </div>
    </>
  );
}
