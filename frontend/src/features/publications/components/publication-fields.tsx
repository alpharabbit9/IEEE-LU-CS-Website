'use client';

import { useQuery } from '@tanstack/react-query';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { FormField, TextareaField } from '@/components/ui/form';
import { SelectField } from '@/components/ui/select-field';
import { PeopleField } from '@/features/members/components/people-field';
import { browserApi } from '@/lib/api/browser-client';
import { chapterToday } from '@/lib/dates';
import { MAX_AUTHORS, type PublicationValues } from '../schema';
import type { PublicationType } from '../types';

/** The fields of a publication, for its author and for reviewers alike (PUB-01..03). */
export function PublicationFields({
  form,
}: {
  form: UseFormReturn<PublicationValues>;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const { data: types = [], isError } = useQuery({
    queryKey: ['publication-types'],
    queryFn: () => browserApi<PublicationType[]>('/publications/types'),
    staleTime: 5 * 60_000,
  });
  return (
    <>
      <FormField
        label="Title"
        maxLength={300}
        autoComplete="off"
        error={errors.title?.message}
        {...register('title')}
      />
      <Controller
        name="authors"
        control={control}
        render={({ field }) => (
          <PeopleField
            label="Authors"
            hint="In the order they are printed."
            error={errors.authors?.message}
            max={MAX_AUTHORS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <div className="grid gap-md sm:grid-cols-2">
        <Controller
          name="typeId"
          control={control}
          // Controlled, so the saved type shows once the list of types has arrived.
          render={({ field }) => (
            <SelectField
              label="Type"
              error={
                errors.typeId?.message ??
                (isError ? 'The types could not be loaded.' : undefined)
              }
              {...field}
            >
              <option value="">Choose…</option>
              {types.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
          )}
        />
        <FormField
          label="Published on"
          type="date"
          max={chapterToday()}
          error={errors.publicationDate?.message}
          {...register('publicationDate')}
        />
      </div>
      <FormField
        label="Where it appeared"
        maxLength={300}
        autoComplete="off"
        hint="Journal, conference, repository or university, as it should be cited."
        error={errors.venue?.message}
        {...register('venue')}
      />
      <TextareaField
        label="Abstract"
        rows={8}
        maxLength={5000}
        error={errors.abstract?.message}
        {...register('abstract')}
      />
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="DOI (optional)"
          maxLength={200}
          autoComplete="off"
          hint="For example 10.1109/5.771073."
          error={errors.doi?.message}
          {...register('doi')}
        />
        <FormField
          label="IEEE Xplore link (optional)"
          type="url"
          inputMode="url"
          maxLength={500}
          autoComplete="off"
          error={errors.xploreUrl?.message}
          {...register('xploreUrl')}
        />
      </div>
    </>
  );
}
