'use client';

import { UserPlus, X } from 'lucide-react';
import { type ReactElement, useId, useState } from 'react';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FormField } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useNotify } from '@/components/ui/toast';
import { MemberPicker } from '@/features/members/components/member-picker';
import { eventErrorMessage } from '../../error-messages';
import {
  EVENT_MEMBERS,
  useChangeEvents,
  useEventOptions,
} from '../../hooks/use-events';
import type { AdminEvent, ParticipationResult } from '../../types';

type Person = { name: string } & (
  { memberId: string } | { email: string | null }
);

/** EVT-20, EVT-23: several people in one role, saved together or not at all. */
export function AddParticipantsDialog({
  event,
  trigger,
}: {
  event: AdminEvent;
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>Add people who took part</DialogTitle>
        <DialogDescription>
          Choose members, or write down guests by name.
        </DialogDescription>
        <AddParticipants event={event} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function AddParticipants({
  event,
  onDone,
}: {
  event: AdminEvent;
  onDone: () => void;
}) {
  const roleId = useId();
  const roles = useEventOptions().data?.participationRoles ?? [];
  const [role, setRole] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents<ParticipationResult>();
  const notify = useNotify();
  const add = (person: Person) => {
    setError(null);
    setPeople((current) => [...current, person]);
  };

  const save = async () => {
    if (people.length === 0) {
      setError('Choose at least one person.');
      return;
    }
    setError(null);
    try {
      await change.mutateAsync({
        path: `/${event.id}/participations`,
        method: 'POST',
        body: {
          role: role || roles[0]?.code,
          people: people.map((one) =>
            'memberId' in one ? { memberId: one.memberId } : one,
          ),
        },
      });
      notify(
        people.length === 1
          ? '1 person added'
          : `${people.length} people added`,
        event.title,
      );
      onDone();
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-xs">
        <Label htmlFor={roleId}>They took part as</Label>
        <NativeSelect
          id={roleId}
          value={role || (roles[0]?.code ?? '')}
          onChange={({ target }) => setRole(target.value)}
        >
          {roles.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <MemberPicker
        source={EVENT_MEMBERS}
        label="Add a member"
        exclude={people.flatMap((one) =>
          'memberId' in one ? one.memberId : [],
        )}
        onPick={({ id, fullName }) => add({ memberId: id, name: fullName })}
      />
      <GuestFields onAdd={add} />
      {people.length > 0 && (
        <ul aria-label="People to add" className="flex flex-wrap gap-sm">
          {people.map((person, index) => (
            <li
              key={index}
              className="flex items-center gap-xs rounded-pill border border-border bg-page pl-md type-body text-primary"
            >
              {person.name}
              <button
                type="button"
                aria-label={`Leave out ${person.name}`}
                className="inline-flex size-11 items-center justify-center rounded-pill text-muted transition-colors duration-fast hover:text-primary"
                onClick={() =>
                  setPeople((current) => current.filter((_, i) => i !== index))
                }
              >
                <X aria-hidden strokeWidth={1.5} className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary" />}>
          Cancel
        </DialogClose>
        <Button onClick={save} loading={change.isPending}>
          {change.isPending
            ? 'Adding…'
            : people.length > 1
              ? `Add ${people.length} people`
              : 'Add to the event'}
        </Button>
      </DialogFooter>
    </div>
  );
}

function GuestFields({ onAdd }: { onAdd: (person: Person) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [problems, setProblems] = useState<{ name?: string; email?: string }>(
    {},
  );
  const add = () => {
    const guest = { name: name.trim(), email: email.trim() };
    const found = {
      ...(guest.name.length < 2 && { name: 'Enter the name of the guest.' }),
      ...(guest.email &&
        !z.email().safeParse(guest.email).success && {
          email: 'Enter an email address like name@example.org.',
        }),
    };
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    onAdd({ name: guest.name, email: guest.email || null });
    setName('');
    setEmail('');
  };
  return (
    <fieldset
      className="flex flex-col gap-md rounded-sm border border-border p-md"
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          add();
        }
      }}
    >
      <legend className="px-xs type-body font-medium text-primary">
        Add a guest
      </legend>
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="Guest name"
          name="guest-name"
          autoComplete="off"
          maxLength={120}
          value={name}
          error={problems.name}
          onChange={({ target }) => setName(target.value)}
        />
        <FormField
          label="Guest email (optional)"
          name="guest-email"
          type="email"
          autoComplete="off"
          maxLength={254}
          value={email}
          error={problems.email}
          onChange={({ target }) => setEmail(target.value)}
        />
      </div>
      <Button variant="secondary" className="self-start" onClick={add}>
        <UserPlus aria-hidden strokeWidth={1.5} className="size-5" />
        Add guest to the list
      </Button>
    </fieldset>
  );
}
