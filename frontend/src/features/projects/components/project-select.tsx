'use client';

import { useQuery } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import { SelectField } from '@/components/ui/select-field';
import { browserApi } from '@/lib/api/browser-client';

export interface ProjectOption {
  id: string;
  title: string;
}

/** ACH-02: the project behind an achievement. Not there while there is nothing to choose. */
export function ProjectSelect({
  source,
  kept,
  ...props
}: Omit<ComponentProps<typeof SelectField>, 'label'> & {
  /** The address that lists the projects. */
  source: string;
  /** The present choice, offered even when it is no longer public. */
  kept?: ProjectOption | null;
}) {
  const { data = [] } = useQuery({
    queryKey: ['project-options', source],
    queryFn: () => browserApi<ProjectOption[]>(source),
  });
  const options =
    kept && !data.some(({ id }) => id === kept.id) ? [kept, ...data] : data;
  if (options.length === 0) return null;
  return (
    <SelectField label="Related project (optional)" {...props}>
      <option value="">None</option>
      {options.map(({ id, title }) => (
        <option key={id} value={id}>
          {title}
        </option>
      ))}
    </SelectField>
  );
}
