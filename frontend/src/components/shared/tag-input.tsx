'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Short words as chips: Enter or a comma adds one, Backspace in the empty field takes the last. */
export function TagInput({
  id,
  label,
  hint,
  error,
  max,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  max: number;
  value: readonly string[];
  onChange: (tags: string[]) => void;
}) {
  const [text, setText] = useState('');
  const isFull = value.length >= max;

  const add = (typed: string) => {
    const next = [...value];
    for (const part of typed.split(',')) {
      const tag = part.trim().replace(/\s+/g, ' ');
      const known = next.some((one) => one.toLowerCase() === tag.toLowerCase());
      if (tag && !known && next.length < max) next.push(tag);
    }
    setText('');
    if (next.length !== value.length) onChange(next);
  };

  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={id}>{label}</Label>
      {value.length > 0 && (
        <ul aria-label={label} className="flex flex-wrap gap-sm">
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex max-w-full items-center gap-xs rounded-pill bg-primary-50 pl-md type-small font-medium text-on-primary"
            >
              <span className="truncate">{tag}</span>
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                onClick={() => onChange(value.filter((one) => one !== tag))}
                className="flex size-8 shrink-0 items-center justify-center rounded-pill"
              >
                <X aria-hidden strokeWidth={1.5} className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={text}
        maxLength={30}
        autoComplete="off"
        disabled={isFull}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
        onChange={({ target }) =>
          target.value.includes(',') ? add(target.value) : setText(target.value)
        }
        onBlur={() => add(text)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            // Inside a form: Enter adds the word instead of sending everything.
            event.preventDefault();
            add(text);
          }
          if (event.key === 'Backspace' && text === '' && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
      />
      <p id={`${id}-hint`} className="type-small text-muted">
        {isFull ? `That is the most: ${max}.` : hint}
      </p>
      {error && (
        <p id={`${id}-error`} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
