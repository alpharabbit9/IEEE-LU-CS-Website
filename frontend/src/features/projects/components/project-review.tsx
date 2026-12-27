'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FactList } from '@/components/shared/fact-list';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ReviewerDialog,
  ReviewerForm,
} from '@/features/submissions/components/reviewer-form';
import { useReviewedContent } from '@/features/submissions/hooks/use-content';
import {
  canCorrect,
  type SubmissionStatus,
} from '@/features/submissions/types';
import { projectPeriod } from '../period';
import { projectSchema, type ProjectValues, toBody, toValues } from '../schema';
import type { ProjectRecord } from '../types';
import { ProjectFields } from './project-fields';

/** The part of the review panel that knows what a project is. */
export function ProjectReview({
  id,
  status,
}: {
  id: string;
  status: SubmissionStatus;
}) {
  const { data, isError } = useReviewedContent<ProjectRecord>('projects', id);
  if (isError) {
    return (
      <Alert variant="error">
        We could not load the project. Try again in a moment.
      </Alert>
    );
  }
  if (!data) return <Skeleton className="h-60 w-full" />;
  return (
    <>
      <div className="flex flex-wrap items-center gap-sm">
        <Badge variant="accent">{data.category.name}</Badge>
        {data.techStack.map((name) => (
          <Badge key={name}>{name}</Badge>
        ))}
      </div>
      {data.coverUrl && (
        // Already stored at a fitting size, and seen by reviewers only.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={data.coverUrl}
          alt="Cover"
          className="aspect-video w-full rounded-md object-cover"
        />
      )}
      <p className="type-body font-medium break-words text-primary">
        {data.summary}
      </p>
      {data.description && (
        <p className="type-body break-words whitespace-pre-wrap text-secondary">
          {data.description}
        </p>
      )}
      <FactList
        facts={[
          ['Date', projectPeriod(data)],
          [
            'Team',
            data.team
              .map(({ name, role }) => (role ? `${name} (${role})` : name))
              .join(', '),
          ],
          ['Code', data.repoUrl],
          ['Try it', data.demoUrl],
        ]}
      />
      {canCorrect(status) && (
        <div>
          <ReviewerDialog
            trigger={<Button variant="secondary">Edit the text</Button>}
          >
            {(close) => <Correction project={data} onDone={close} />}
          </ReviewerDialog>
        </div>
      )}
    </>
  );
}

function Correction({
  project,
  onDone,
}: {
  project: ProjectRecord;
  onDone: () => void;
}) {
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toValues(project),
  });
  return (
    <ReviewerForm
      path="projects"
      id={project.id}
      title={project.title}
      form={form}
      toBody={toBody}
      onDone={onDone}
    >
      <ProjectFields form={form} kept={project.category} />
    </ReviewerForm>
  );
}
