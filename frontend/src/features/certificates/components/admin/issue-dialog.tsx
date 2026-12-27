'use client';

import { type FormEvent, type ReactElement, useState } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { useNotify } from '@/components/ui/toast';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { certificateErrorMessage } from '../../error-messages';
import {
  useCertifiableAchievements,
  useCertifiableEvents,
  useCertifiablePeople,
  useIssueCertificate,
} from '../../hooks/use-certificates';
import { IssueDetailsFields, readIssueDetails } from './issue-details-fields';

type Source = { participationId: string } | { achievementId: string } | null;

/** CER-01: one certificate, for a participation or an achievement on record. */
export function IssueDialog({
  trigger,
  onIssued,
}: {
  trigger: ReactElement;
  onIssued: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'event' | 'achievement'>('event');
  const [source, setSource] = useState<Source>(null);
  const issue = useIssueCertificate();
  const notify = useNotify();

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!source) return;
    try {
      const created = await issue.mutateAsync({
        ...source,
        ...readIssueDetails(event.currentTarget),
      });
      setOpen(false);
      notify('Certificate issued', created.recipient);
      onIssued(created.id);
    } catch {
      // Shown below from the mutation itself.
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setSource(null);
        issue.reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="overscroll-contain sm:max-w-160">
        <DialogTitle>Issue one certificate</DialogTitle>
        <DialogDescription>
          For something that is on record. The person gets a notice and can
          download it at once.
        </DialogDescription>
        <form noValidate onSubmit={send} className="flex flex-col gap-lg">
          <fieldset className="flex flex-wrap gap-x-lg gap-y-sm">
            <legend className="mb-xs type-small font-medium text-primary">
              What is it for?
            </legend>
            {(
              [
                ['event', 'Taking part in an event'],
                ['achievement', 'An achievement'],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-sm py-xs type-body text-primary"
              >
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  checked={kind === value}
                  onChange={() => {
                    setKind(value);
                    setSource(null);
                  }}
                  className="size-4 accent-primary-500"
                />
                {label}
              </label>
            ))}
          </fieldset>
          {kind === 'event' ? (
            <ParticipationChoice onChoose={setSource} />
          ) : (
            <AchievementChoice source={source} onChoose={setSource} />
          )}
          <IssueDetailsFields />
          <div aria-live="polite" className="empty:hidden">
            {issue.isError && (
              <Alert variant="error">
                {certificateErrorMessage(issue.error)}
              </Alert>
            )}
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={!source} loading={issue.isPending}>
              {issue.isPending ? 'Issuing…' : 'Issue certificate'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ParticipationChoice({
  onChoose,
}: {
  onChoose: (source: Source) => void;
}) {
  const [eventId, setEventId] = useState('');
  const [personId, setPersonId] = useState('');
  const events = useCertifiableEvents();
  const { data } = useCertifiablePeople(eventId);
  const choose = (id: string) => {
    setPersonId(id);
    onChoose(id ? { participationId: id } : null);
  };
  return (
    <div className="grid gap-md sm:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-xs">
        <Label htmlFor="issue-event">Event</Label>
        <NativeSelect
          id="issue-event"
          value={eventId}
          onChange={(event) => {
            setEventId(event.target.value);
            choose('');
          }}
        >
          <option value="">Choose an event</option>
          {events.data?.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex min-w-0 flex-col gap-xs">
        <Label htmlFor="issue-person">Person</Label>
        <NativeSelect
          id="issue-person"
          value={personId}
          disabled={!data}
          onChange={(event) => choose(event.target.value)}
        >
          <option value="">Choose a person</option>
          {data?.people.map((person) => (
            <option
              key={person.participationId}
              value={person.participationId}
              disabled={person.hasCertificate}
            >
              {person.name}, {person.roleName}
              {person.hasCertificate && ' (has one)'}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  );
}

function AchievementChoice({
  source,
  onChoose,
}: {
  source: Source;
  onChoose: (source: Source) => void;
}) {
  const [text, setText] = useState('');
  const search = useDebouncedValue(text.trim());
  const { data } = useCertifiableAchievements(search);
  const chosen = source && 'achievementId' in source && source.achievementId;
  return (
    <div className="flex flex-col gap-sm">
      <Label htmlFor="issue-achievement">Find a published achievement</Label>
      <Input
        id="issue-achievement"
        type="search"
        autoComplete="off"
        maxLength={100}
        value={text}
        aria-describedby="issue-achievement-hint"
        onChange={(event) => {
          setText(event.target.value);
          onChoose(null);
        }}
      />
      <p id="issue-achievement-hint" className="type-small text-muted">
        Type a part of its title or of the member’s name.
      </p>
      {search && data && (
        <fieldset
          aria-live="polite"
          className="flex max-h-60 flex-col overflow-y-auto overscroll-contain"
        >
          <legend className="sr-only">Achievements found</legend>
          {data.length === 0 && (
            <p className="type-body text-muted">No achievement found.</p>
          )}
          {data.map(({ id, title, memberName, hasCertificate }) => (
            <label
              key={id}
              className="flex cursor-pointer items-start gap-sm border-t border-border py-sm type-body text-primary has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type="radio"
                name="achievement"
                value={id}
                checked={chosen === id}
                disabled={hasCertificate}
                onChange={() => onChoose({ achievementId: id })}
                className="mt-xs size-4 shrink-0 accent-primary-500"
              />
              <span className="min-w-0 break-words">
                {title}
                <span className="block type-small text-secondary">
                  {memberName}
                  {hasCertificate && ', has a certificate'}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
