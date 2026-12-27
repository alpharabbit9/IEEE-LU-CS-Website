'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useCertifiablePeople } from '../../hooks/use-certificates';
import type { CertifiableEvent, CertifiablePerson } from '../../types';

/** By role, each with its own "everyone", because a certificate depends on the role. */
export function PeopleStep({
  event,
  chosen,
  onChange,
  onBack,
  onNext,
}: {
  event: CertifiableEvent;
  chosen: ReadonlySet<string>;
  onChange: (chosen: ReadonlySet<string>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { data, isPending, isError } = useCertifiablePeople(event.id);
  const people = data?.people ?? [];
  const open = people.filter(({ hasCertificate }) => !hasCertificate);
  const roles = Map.groupBy(people, ({ roleName }) => roleName);
  const set = (some: CertifiablePerson[], on: boolean) => {
    const next = new Set(chosen);
    for (const { participationId: id, hasCertificate } of some) {
      if (on && !hasCertificate) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };
  return (
    <>
      <p className="type-body break-words text-secondary">
        On record for {event.title}.
        {data &&
          data.externalCount > 0 &&
          ` ${data.externalCount} ${data.externalCount === 1 ? 'guest is' : 'guests are'} not listed: only members can get a certificate.`}
      </p>
      {isPending && <Skeleton className="h-60 w-full" />}
      {isError && (
        <Alert variant="error">
          We could not load the people. Try again in a moment.
        </Alert>
      )}
      {data && open.length === 0 && (
        <p className="type-body text-muted">
          Everyone on record already has a certificate.
        </p>
      )}
      {open.length > 0 && (
        <Everyone
          label={`Everyone (${open.length})`}
          some={open}
          chosen={chosen}
          onChange={set}
        />
      )}
      {[...roles].map(([role, some]) => {
        const free = some.filter(({ hasCertificate }) => !hasCertificate);
        return (
          <fieldset
            key={role}
            className="flex flex-col gap-xs rounded-md border border-border bg-surface-card p-md"
          >
            <legend className="px-xs type-h4 text-primary">{role}</legend>
            {free.length > 1 && (
              <Everyone
                label={`All in this role (${free.length})`}
                some={free}
                chosen={chosen}
                onChange={set}
              />
            )}
            <div className="grid gap-x-lg sm:grid-cols-2 lg:grid-cols-3">
              {some.map((person) => (
                <Checkbox
                  key={person.participationId}
                  label={
                    person.hasCertificate
                      ? `${person.name} (has one)`
                      : person.name
                  }
                  disabled={person.hasCertificate}
                  checked={chosen.has(person.participationId)}
                  onChange={({ target }) => set([person], target.checked)}
                />
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-md">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button disabled={chosen.size === 0} onClick={onNext}>
          Next: check
        </Button>
        <p role="status" className="type-small text-secondary tabular-nums">
          {chosen.size} chosen
        </p>
      </div>
    </>
  );
}

function Everyone({
  label,
  some,
  chosen,
  onChange,
}: {
  label: string;
  some: CertifiablePerson[];
  chosen: ReadonlySet<string>;
  onChange: (some: CertifiablePerson[], on: boolean) => void;
}) {
  const count = some.filter(({ participationId }) =>
    chosen.has(participationId),
  ).length;
  return (
    <Checkbox
      label={label}
      className="font-medium"
      checked={count === some.length}
      ref={(input) => {
        if (input) input.indeterminate = count > 0 && count < some.length;
      }}
      onChange={({ target }) => onChange(some, target.checked)}
    />
  );
}
