'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArticleBody } from '@/components/shared/article-body';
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
import { postSchema, type PostValues, toValues } from '../schema';
import type { PostRecord } from '../types';
import { PostFields } from './post-fields';

/** The part of the review panel that knows what a post is: the article as readers will see it. */
export function PostReview({
  id,
  status,
}: {
  id: string;
  status: SubmissionStatus;
}) {
  const { data, isError } = useReviewedContent<PostRecord>('posts', id);
  if (isError) {
    return (
      <Alert variant="error">
        We could not load the post. Try again in a moment.
      </Alert>
    );
  }
  if (!data) return <Skeleton className="h-60 w-full" />;
  return (
    <>
      <div className="flex flex-wrap items-center gap-sm">
        <Badge variant="accent">{data.type.name}</Badge>
        {data.tags.map((tag) => (
          <Badge key={tag}>{tag}</Badge>
        ))}
        <span className="type-small text-muted tabular-nums">
          {data.readingTimeMinutes} min read
        </span>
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
      <ArticleBody html={data.body} className="type-body text-primary" />
      {canCorrect(status) && (
        <div>
          <ReviewerDialog
            trigger={<Button variant="secondary">Edit the text</Button>}
          >
            {(close) => <Correction post={data} onDone={close} />}
          </ReviewerDialog>
        </div>
      )}
    </>
  );
}

function Correction({
  post,
  onDone,
}: {
  post: PostRecord;
  onDone: () => void;
}) {
  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: toValues(post),
  });
  return (
    <ReviewerForm
      path="posts"
      id={post.id}
      title={post.title}
      form={form}
      toBody={(values) => values}
      onDone={onDone}
    >
      <PostFields form={form} />
    </ReviewerForm>
  );
}
