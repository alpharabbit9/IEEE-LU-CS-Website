'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ADMIN_MESSAGES } from '../error-messages';
import { useContentDomains } from '../hooks/use-admin-accounts';

interface SectionCheckboxesProps {
  /** `register('scopes')`: checkboxes sharing a name give React Hook Form an array of codes. */
  registration: UseFormRegisterReturn<'scopes'>;
  idPrefix: string;
  error?: string;
}

/** The sections (content domains) a Department Admin manages, from the API (ROLE-02). */
export function SectionCheckboxes({
  registration,
  idPrefix,
  error,
}: SectionCheckboxesProps) {
  const domains = useContentDomains();
  const hintId = `${idPrefix}-sections-hint`;
  const errorId = `${idPrefix}-sections-error`;

  return (
    <fieldset
      className="flex flex-col gap-xs"
      aria-describedby={[hintId, error ? errorId : null]
        .filter(Boolean)
        .join(' ')}
      aria-invalid={error ? true : undefined}
    >
      <legend className="type-small font-medium text-secondary">
        Sections
      </legend>
      <p id={hintId} className="type-small text-muted">
        A Department Admin manages only the sections ticked here.
      </p>
      {domains.isPending && <Skeleton className="h-24 w-full rounded-sm" />}
      {domains.isError && (
        <p className="type-small text-danger-500">
          {ADMIN_MESSAGES.sectionsFailed}
        </p>
      )}
      {domains.data && (
        <div className="grid grid-cols-1 gap-x-md sm:grid-cols-2">
          {domains.data.map((domain) => (
            <Checkbox
              key={domain.code}
              label={domain.name}
              value={domain.code}
              {...registration}
            />
          ))}
        </div>
      )}
      {error && (
        <p
          id={errorId}
          className="type-small text-danger-500"
          aria-live="polite"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
