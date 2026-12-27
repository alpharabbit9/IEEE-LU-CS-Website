'use client';

import type { FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { certificateErrorMessage } from '../../error-messages';
import {
  useBulkIssue,
  useCertifiablePeople,
} from '../../hooks/use-certificates';
import {
  type BulkResult,
  type CertifiableEvent,
  TYPE_LABELS,
} from '../../types';
import { IssueDetailsFields, readIssueDetails } from './issue-details-fields';

export function ConfirmStep({
  event,
  chosen,
  onBack,
  onDone,
}: {
  event: CertifiableEvent;
  chosen: ReadonlySet<string>;
  onBack: () => void;
  onDone: (result: BulkResult) => void;
}) {
  const { data } = useCertifiablePeople(event.id);
  const issue = useBulkIssue();
  const people = (data?.people ?? []).filter(({ participationId }) =>
    chosen.has(participationId),
  );
  const types = Map.groupBy(people, ({ type }) => type);

  const send = async (submit: FormEvent<HTMLFormElement>) => {
    submit.preventDefault();
    try {
      onDone(
        await issue.mutateAsync({
          eventId: event.id,
          participationIds: [...chosen],
          ...readIssueDetails(submit.currentTarget),
        }),
      );
    } catch {
      // Shown below from the mutation itself.
    }
  };

  return (
    <form noValidate onSubmit={send} className="flex flex-col gap-lg">
      <div className="flex flex-col gap-md rounded-md border border-border bg-surface-card p-lg">
        <p className="type-h4 break-words text-primary">{event.title}</p>
        <dl className="flex flex-col gap-md">
          {[...types].map(([type, some]) => (
            <div key={type} className="flex flex-col gap-xs">
              <dt className="type-small font-medium text-primary tabular-nums">
                {TYPE_LABELS[type]} ({some.length})
              </dt>
              <dd className="type-body break-words text-secondary">
                {some.map(({ name }) => name).join(', ')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <IssueDetailsFields />
      <p className="type-body text-secondary">
        Everyone on this list gets a notice and can download it at once.
      </p>
      <div aria-live="polite" className="empty:hidden">
        {issue.isError && (
          <Alert variant="error">{certificateErrorMessage(issue.error)}</Alert>
        )}
      </div>
      <div className="flex flex-wrap gap-md">
        <Button variant="secondary" disabled={issue.isPending} onClick={onBack}>
          Back
        </Button>
        <Button type="submit" loading={issue.isPending}>
          {issue.isPending
            ? 'Issuing…'
            : chosen.size === 1
              ? 'Issue 1 certificate'
              : `Issue ${chosen.size} certificates`}
        </Button>
      </div>
    </form>
  );
}
