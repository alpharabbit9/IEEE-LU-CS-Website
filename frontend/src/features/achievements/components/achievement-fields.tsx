import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { FormField, TextareaField } from '@/components/ui/form';
import { SelectField } from '@/components/ui/select-field';
import { useAchievementCategories } from '@/features/submissions/hooks/use-my-submissions';
import {
  type ProjectOption,
  ProjectSelect,
} from '@/features/projects/components/project-select';
import { chapterToday } from '@/lib/dates';
import type { AchievementValues } from '../schema';
import type { AchievementCategory } from '../types';

/** The fields of an achievement, for its author and for reviewers alike (ACH-02). */
export function AchievementFields({
  register,
  errors,
  kept,
  projects,
  keptProject,
}: {
  register: UseFormRegister<AchievementValues>;
  errors: FieldErrors<AchievementValues>;
  /** The present category, offered even after it was retired. */
  kept?: AchievementCategory;
  /** The address with the projects of whoever achieved this. */
  projects: string;
  keptProject?: ProjectOption | null;
}) {
  const { data = [], isError } = useAchievementCategories();
  const categories =
    kept && !data.some(({ id }) => id === kept.id) ? [kept, ...data] : data;
  return (
    <>
      <FormField
        label="Title"
        maxLength={160}
        autoComplete="off"
        hint="What was achieved, for example “Best paper award”."
        error={errors.title?.message}
        {...register('title')}
      />
      <div className="grid gap-md sm:grid-cols-2">
        <SelectField
          label="Category"
          error={
            errors.categoryId?.message ??
            (isError ? 'The categories could not be loaded.' : undefined)
          }
          {...register('categoryId')}
        >
          <option value="">Choose…</option>
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <FormField
          label="Date"
          type="date"
          max={chapterToday()}
          error={errors.achievementDate?.message}
          {...register('achievementDate')}
        />
        <FormField
          label="Rank (optional)"
          maxLength={80}
          autoComplete="off"
          hint="For example “1st place”."
          error={errors.rank?.message}
          {...register('rank')}
        />
        <FormField
          label="Competition or event (optional)"
          maxLength={160}
          autoComplete="off"
          error={errors.eventName?.message}
          {...register('eventName')}
        />
      </div>
      <FormField
        label="Given by (optional)"
        maxLength={160}
        autoComplete="off"
        error={errors.issuer?.message}
        {...register('issuer')}
      />
      <ProjectSelect
        source={projects}
        kept={keptProject}
        error={errors.projectId?.message}
        {...register('projectId')}
      />
      <TextareaField
        label="Description (optional)"
        rows={4}
        maxLength={1000}
        error={errors.description?.message}
        {...register('description')}
      />
      <FormField
        label="Link that proves it (optional)"
        type="url"
        inputMode="url"
        maxLength={500}
        autoComplete="off"
        hint="Only reviewers see this."
        error={errors.proofUrl?.message}
        {...register('proofUrl')}
      />
    </>
  );
}
