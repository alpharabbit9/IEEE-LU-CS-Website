'use client';

import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Contributor } from '../types';
import { MemberPicker } from './member-picker';

/** What the API takes for each person. */
export const toPeople = (people: readonly Contributor[]) =>
  people.map(({ memberId, name, role }) => ({
    memberId,
    externalName: memberId ? null : name,
    ...(role !== undefined && { role: role || null }),
  }));

/** An ordered list of people: members by search, others by name (INN-02, PUB-02). */
export function PeopleField({
  label,
  hint,
  error,
  max,
  withRoles = false,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  error?: string;
  max: number;
  withRoles?: boolean;
  value: readonly Contributor[];
  onChange: (people: Contributor[]) => void;
}) {
  const id = useId();
  const [name, setName] = useState('');
  const [said, setSaid] = useState('');
  const isFull = value.length >= max;

  const add = (person: Contributor) => {
    onChange([...value, withRoles ? { ...person, role: '' } : person]);
    setSaid(`${person.name} added`);
  };
  const addByName = () => {
    const trimmed = name.trim();
    if (!trimmed || isFull) return;
    add({ memberId: null, name: trimmed });
    setName('');
  };
  const move = (from: number, step: 1 | -1) => {
    const next = [...value];
    const [person] = next.splice(from, 1);
    next.splice(from + step, 0, person);
    onChange(next);
    setSaid(`${person.name} is now number ${from + step + 1}`);
  };
  const remove = (index: number) => {
    onChange(value.filter((_, other) => other !== index));
    setSaid(`${value[index].name} removed`);
  };

  return (
    <fieldset
      aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
      className="flex min-w-0 flex-col gap-md"
    >
      <legend className="type-small font-medium text-primary">{label}</legend>
      <p id={`${id}-hint`} className="-mt-sm type-small text-muted">
        {hint}
      </p>
      {value.length > 0 && (
        <ol className="flex flex-col gap-sm">
          {value.map((person, index) => (
            <li
              key={person.memberId ?? `name-${person.name}-${index}`}
              className="flex flex-wrap items-center gap-sm rounded-sm bg-page px-md py-sm"
            >
              <span
                aria-hidden
                className="w-6 type-small text-muted tabular-nums"
              >
                {index + 1}.
              </span>
              <span className="flex min-w-40 flex-1 flex-col">
                <span className="type-body font-medium break-words text-primary">
                  {person.name}
                </span>
                <span className="type-small text-muted">
                  {person.memberId ? 'Member' : 'Not a member'}
                </span>
              </span>
              {withRoles && (
                <Input
                  aria-label={`What ${person.name} did`}
                  placeholder="Role (optional)"
                  maxLength={80}
                  autoComplete="off"
                  className="w-full bg-surface-card sm:w-56"
                  value={person.role ?? ''}
                  onChange={({ target }) =>
                    onChange(
                      value.map((one, other) =>
                        other === index ? { ...one, role: target.value } : one,
                      ),
                    )
                  }
                />
              )}
              <span className="ml-auto flex">
                <IconButton
                  label={`Move ${person.name} up`}
                  icon={ArrowUp}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                />
                <IconButton
                  label={`Move ${person.name} down`}
                  icon={ArrowDown}
                  disabled={index === value.length - 1}
                  onClick={() => move(index, 1)}
                />
                <IconButton
                  label={`Remove ${person.name}`}
                  icon={X}
                  onClick={() => remove(index)}
                />
              </span>
            </li>
          ))}
        </ol>
      )}
      {!isFull && (
        <div className="grid gap-md sm:grid-cols-2">
          <MemberPicker
            source="/me/member-options"
            label="Add a member"
            hint="Type a part of the name."
            exclude={value.flatMap(({ memberId }) => memberId ?? [])}
            onPick={(member) =>
              add({ memberId: member.id, name: member.fullName })
            }
          />
          <div className="flex flex-col gap-xs">
            <Label htmlFor={`${id}-name`}>Add someone else</Label>
            <div className="flex gap-sm">
              <Input
                id={`${id}-name`}
                maxLength={120}
                autoComplete="off"
                className="min-w-0 flex-1"
                value={name}
                onChange={({ target }) => setName(target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  // Enter adds the person; it must not send the form around it.
                  event.preventDefault();
                  addByName();
                }}
              />
              <Button
                variant="secondary"
                disabled={!name.trim()}
                onClick={addByName}
              >
                <Plus aria-hidden strokeWidth={1.5} className="size-5" />
                Add
              </Button>
            </div>
            <p className="type-small text-muted">Shown as a plain name.</p>
          </div>
        </div>
      )}
      <span role="status" className="sr-only">
        {said}
      </span>
      {error && (
        <p id={`${id}-error`} className="type-small text-danger-500">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function IconButton({
  label,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: typeof X;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-sm text-secondary transition-[background-color,scale] duration-fast ease-out hover:bg-surface-card hover:text-primary motion-safe:not-disabled:active:scale-96 disabled:opacity-40"
    >
      <Icon aria-hidden strokeWidth={1.5} className="size-5" />
    </button>
  );
}
