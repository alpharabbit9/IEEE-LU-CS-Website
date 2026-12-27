'use client';

import { useQuery } from '@tanstack/react-query';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { TagInput } from '@/components/shared/tag-input';
import { FormField, TextareaField } from '@/components/ui/form';
import { SelectField } from '@/components/ui/select-field';
import { PeopleField } from '@/features/members/components/people-field';
import { browserApi } from '@/lib/api/browser-client';
import { chapterToday } from '@/lib/dates';
import { MAX_TEAM, MAX_TECH, type ProjectValues } from '../schema';
import type { ProjectCategory } from '../types';

/** The fields of a project, for its author and for reviewers alike (INN-01). */
export function ProjectFields({
  form,
  kept,
}: {
  form: UseFormReturn<ProjectValues>;
  /** The present category, offered even after it was retired. */
  kept?: ProjectCategory;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const { data = [], isError } = useQuery({
    queryKey: ['project-categories'],
    queryFn: () => browserApi<ProjectCategory[]>('/projects/categories'),
    staleTime: 5 * 60_000,
  });
  const categories =
    kept && !data.some(({ id }) => id === kept.id) ? [kept, ...data] : data;
  return (
    <>
      <FormField
        label="Title"
        maxLength={160}
        autoComplete="off"
        error={errors.title?.message}
        {...register('title')}
      />
      <TextareaField
        label="Summary"
        rows={2}
        maxLength={300}
        hint="One or two sentences: what it is and who it helps."
        error={errors.summary?.message}
        {...register('summary')}
      />
      <TextareaField
        label="Description (optional)"
        rows={6}
        maxLength={3000}
        hint="How it works and what you learned."
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid gap-md sm:grid-cols-3">
        <Controller
          name="categoryId"
          control={control}
          // Controlled, so the saved category shows once the list has arrived.
          render={({ field }) => (
            <SelectField
              label="Category"
              error={
                errors.categoryId?.message ??
                (isError ? 'The categories could not be loaded.' : undefined)
              }
              {...field}
            >
              <option value="">Choose…</option>
              {categories.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
          )}
        />
        <FormField
          label="Started"
          type="date"
          max={chapterToday()}
          error={errors.startedAt?.message}
          {...register('startedAt')}
        />
        <FormField
          label="Finished (optional)"
          type="date"
          max={chapterToday()}
          hint="Empty while it goes on."
          error={errors.completedAt?.message}
          {...register('completedAt')}
        />
      </div>
      <Controller
        name="team"
        control={control}
        render={({ field }) => (
          <PeopleField
            label="Team"
            hint="Everybody who worked on it. Members are linked to their profiles."
            error={errors.team?.message}
            max={MAX_TEAM}
            withRoles
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        name="techStack"
        control={control}
        render={({ field }) => (
          <TagInput
            id="project-tech"
            label="Built with (optional)"
            hint="Press Enter after each one, for example “Arduino”."
            error={errors.techStack?.message}
            max={MAX_TECH}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <div className="grid gap-md sm:grid-cols-2">
        <FormField
          label="Link to the code (optional)"
          type="url"
          inputMode="url"
          maxLength={500}
          autoComplete="off"
          error={errors.repoUrl?.message}
          {...register('repoUrl')}
        />
        <FormField
          label="Link to try it (optional)"
          type="url"
          inputMode="url"
          maxLength={500}
          autoComplete="off"
          error={errors.demoUrl?.message}
          {...register('demoUrl')}
        />
      </div>
    </>
  );
}
