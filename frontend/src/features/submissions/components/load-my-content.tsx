'use client';

import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { TextLink } from '@/components/ui/text-link';
import { ApiError } from '@/lib/api/api-error';
import {
  type ContentPath,
  type MyContent,
  useMyContent,
} from '../hooks/use-content';

/** Loads something of the author's own and says so when it can no longer be edited. */
export function LoadMyContent<T extends MyContent>({
  path,
  id,
  children,
}: {
  path: ContentPath;
  id: string;
  children: (content: T) => ReactNode;
}) {
  const { data, error } = useMyContent<T>(path, id);
  if (error && !data) {
    return (
      <Alert variant="error">
        {error instanceof ApiError && [400, 404].includes(error.status)
          ? 'This does not exist, or it is not yours.'
          : 'This could not be loaded. Try again in a moment.'}
      </Alert>
    );
  }
  if (!data) {
    return (
      <div className="flex flex-col gap-md">
        <span className="sr-only" role="status">
          Loading…
        </span>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (data.status !== 'DRAFT' && data.status !== 'RETURNED') {
    return (
      <EmptyList
        icon={Lock}
        action={
          <TextLink href="/me/submissions">Back to my submissions</TextLink>
        }
      >
        This is with the reviewers or already decided, so it can’t be edited
        here.
      </EmptyList>
    );
  }
  return children(data);
}
