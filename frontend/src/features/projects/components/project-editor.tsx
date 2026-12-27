'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import type { Contributor } from '@/features/members/types';
import { AuthorForm } from '@/features/submissions/components/author-form';
import { LoadMyContent } from '@/features/submissions/components/load-my-content';
import { projectSchema, type ProjectValues, toBody, toValues } from '../schema';
import type { MyProject } from '../types';
import { ProjectFields } from './project-fields';

/** `/me/submissions/projects/…` (INN-01, SUB-03). */
export function ProjectEditor({
  id,
  me,
}: {
  id?: string;
  /** Starts the team of a new project. */
  me?: Contributor;
}) {
  if (!id) return <Editor me={me} />;
  return (
    <LoadMyContent<MyProject> path="projects" id={id}>
      {(project) => <Editor saved={project} />}
    </LoadMyContent>
  );
}

function Editor({ saved, me }: { saved?: MyProject; me?: Contributor }) {
  const [cover, setCover] = useState<ImageChoice>({ kind: 'keep' });
  const [savedCover, setSavedCover] = useState(saved?.coverUrl ?? null);
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toValues(saved, me && [{ ...me, role: '' }]),
  });
  return (
    <AuthorForm
      path="projects"
      saved={saved}
      form={form}
      toBody={toBody}
      attachments={
        cover.kind === 'keep'
          ? []
          : [
              {
                route: 'cover',
                file: cover.kind === 'replace' ? cover.file : null,
              },
            ]
      }
      onStored={(stored) => {
        setSavedCover((stored as MyProject).coverUrl);
        setCover({ kind: 'keep' });
      }}
    >
      <ProjectFields form={form} kept={saved?.category} />
      <ImageField
        // A new field after each save, so it shows the stored picture and forgets the chosen file.
        key={savedCover ?? 'none'}
        id="project-cover"
        label="Cover picture"
        hint="A photo or a screenshot. Optional."
        shape="banner"
        maxMegabytes={6}
        savedUrl={savedCover}
        choice={cover}
        onChange={setCover}
      />
    </AuthorForm>
  );
}
