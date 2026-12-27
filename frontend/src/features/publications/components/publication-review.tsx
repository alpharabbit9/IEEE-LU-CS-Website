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
import { formatDay } from '@/lib/dates';
import {
  publicationSchema,
  type PublicationValues,
  toBody,
  toValues,
} from '../schema';
import type { PublicationRecord } from '../types';
import { PdfControl } from './pdf-control';
import { PublicationFields } from './publication-fields';

/** The part of the review panel that knows what a publication is. */
export function PublicationReview({
  id,
  status,
  canPublish,
}: {
  id: string;
  status: SubmissionStatus;
  canPublish: boolean;
}) {
  const { data, isError } = useReviewedContent<PublicationRecord>(
    'publications',
    id,
  );
  if (isError) {
    return (
      <Alert variant="error">
        We could not load the publication. Try again in a moment.
      </Alert>
    );
  }
  if (!data) return <Skeleton className="h-60 w-full" />;
  return (
    <>
      <div>
        <Badge variant="accent">{data.type.name}</Badge>
      </div>
      <FactList
        facts={[
          ['Authors', data.authors.map(({ name }) => name).join(', ')],
          ['Published in', data.venue],
          ['Date', formatDay(data.publicationDate)],
          ['DOI', data.doi && `https://doi.org/${data.doi}`],
          ['IEEE Xplore', data.xploreUrl],
          ['Citation', data.citation],
        ]}
      />
      <p className="type-body break-words whitespace-pre-wrap text-secondary">
        {data.abstract}
      </p>
      {data.hasPdf && (
        <PdfControl
          publication={data}
          canConfirm={canPublish && canCorrect(status)}
        />
      )}
      {canCorrect(status) && (
        <div>
          <ReviewerDialog
            trigger={<Button variant="secondary">Edit the text</Button>}
          >
            {(close) => <Correction publication={data} onDone={close} />}
          </ReviewerDialog>
        </div>
      )}
    </>
  );
}

function Correction({
  publication,
  onDone,
}: {
  publication: PublicationRecord;
  onDone: () => void;
}) {
  const form = useForm<PublicationValues>({
    resolver: zodResolver(publicationSchema),
    defaultValues: toValues(publication),
  });
  return (
    <ReviewerForm
      path="publications"
      id={publication.id}
      title={publication.title}
      form={form}
      toBody={toBody}
      onDone={onDone}
    >
      <PublicationFields form={form} />
    </ReviewerForm>
  );
}
