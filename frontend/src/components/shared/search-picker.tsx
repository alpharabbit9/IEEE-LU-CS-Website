'use client';

import { Search } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { type ReactNode, useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { browserApi } from '@/lib/api/browser-client';
import { cn } from '@/lib/utils';

/**
 * Finds a record by name (combobox with a list, WAI-ARIA pattern): arrows move, Enter picks, Escape
 * closes. Picking hands the record over and empties the field for the next one.
 */
export function SearchPicker<Option extends { id: string }>({
  source,
  label,
  hint,
  noun,
  exclude = [],
  onPick,
  children,
}: {
  /** The address that answers `search=` with a short list; it may carry a query already. */
  source: string;
  label: string;
  hint?: string;
  /** What is being looked for: one, and several. */
  noun: readonly [one: string, many: string];
  /** Records already chosen. */
  exclude?: readonly string[];
  onPick: (option: Option) => void;
  /** How one of them looks in the list. */
  children: (option: Option) => ReactNode;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useDebouncedValue(text).trim();
  const { data } = useQuery({
    queryKey: ['admin', 'options', source, search],
    queryFn: () =>
      browserApi<Option[]>(
        `${source}${source.includes('?') ? '&' : '?'}${new URLSearchParams({ search })}`,
      ),
    enabled: search !== '',
    placeholderData: keepPreviousData,
  });
  const options = (data ?? []).filter((one) => !exclude.includes(one.id));
  const shown = open && text.trim() !== '' && data !== undefined;

  const pick = (option: Option) => {
    onPick(option);
    setText('');
    setOpen(false);
  };

  return (
    <div
      className="relative flex flex-col gap-xs"
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!currentTarget.contains(relatedTarget)) setOpen(false);
      }}
    >
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Search
          aria-hidden
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 left-md size-4 -translate-y-1/2 text-muted"
        />
        <Input
          id={id}
          role="combobox"
          autoComplete="off"
          maxLength={100}
          aria-expanded={shown}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={
            shown && options[active] ? `${id}-${active}` : undefined
          }
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="pl-2xl"
          value={text}
          onChange={({ target }) => {
            setText(target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              const step = event.key === 'ArrowDown' ? 1 : -1;
              const count = Math.max(1, options.length);
              setActive((current) => (current + step + count) % count);
            } else if (event.key === 'Enter') {
              // Also when nothing matches: Enter here must never send the form around it.
              event.preventDefault();
              if (shown && options[active]) pick(options[active]);
            } else if (event.key === 'Escape' && shown) {
              event.stopPropagation();
              setOpen(false);
            }
          }}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="type-small text-muted">
          {hint}
        </p>
      )}
      {shown && (
        <div className="absolute inset-x-0 top-full z-20 mt-xs overflow-hidden rounded-sm border border-border bg-surface-card shadow-lg">
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={`${noun[1]} found`}
            className="max-h-64 overflow-y-auto overscroll-contain"
          >
            {options.map((option, index) => (
              <li
                key={option.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                // Keeps focus in the field, so its blur does not close the list first.
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActive(index)}
                onClick={() => pick(option)}
                className={cn(
                  'flex cursor-pointer items-center gap-md px-md py-sm',
                  index === active && 'bg-page',
                )}
              >
                {children(option)}
              </li>
            ))}
          </ul>
          {options.length === 0 && (
            <p className="px-md py-sm type-small text-muted">
              Nothing found with this name.
            </p>
          )}
        </div>
      )}
      <span role="status" className="sr-only">
        {shown &&
          `${options.length} ${noun[options.length === 1 ? 0 : 1]} found`}
      </span>
    </div>
  );
}
