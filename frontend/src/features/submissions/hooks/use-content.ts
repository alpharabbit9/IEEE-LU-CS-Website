'use client';

import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';

/** What every kind of submitted content has in common, for its author. */
export interface MyContent {
  id: string;
  submissionId: string;
  status: string;
  feedback: string | null;
}

/** The API's path for a kind: `/me/<path>` for authors, `/admin/<path>` for reviewers. */
export type ContentPath = 'posts' | 'projects' | 'publications';

const MINE = ['me', 'submissions'] as const;
const QUEUE = ['admin', 'submissions'] as const;

function useChange<Input, Output>(
  key: QueryKey,
  run: (input: Input) => Promise<Output>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

export function useMyContent<T extends MyContent>(
  path: ContentPath,
  id: string,
) {
  return useQuery({
    queryKey: [...MINE, path, id],
    queryFn: () => browserApi<T>(`/me/${path}/${id}`),
    // The form holds the author's text; a refetch must not replace it while they write.
    refetchOnWindowFocus: false,
  });
}

/** A file that goes to its own route once the text is stored. */
export interface Attachment {
  route: string;
  /** `null` takes the present one away. */
  file: File | null;
}

/** The text is safe, only a file is not: trying again must not create the content twice. */
export class AttachmentError extends Error {
  constructor(
    readonly contentId: string,
    cause: unknown,
  ) {
    super('A file was not saved', { cause });
  }
}

export interface ContentChange {
  /** Absent for a new one. */
  id?: string;
  body: object;
  attachments?: Attachment[];
}

export function useSaveContent<T extends MyContent>(path: ContentPath) {
  return useChange(MINE, async ({ id, body, attachments }: ContentChange) => {
    let saved = await browserApi<T>(id ? `/me/${path}/${id}` : `/me/${path}`, {
      method: id ? 'PUT' : 'POST',
      body,
    });
    for (const { route, file } of attachments ?? []) {
      let form: FormData | undefined;
      if (file) {
        form = new FormData();
        form.set('file', file);
      }
      try {
        saved = await browserApi<T>(`/me/${path}/${saved.id}/${route}`, {
          method: form ? 'POST' : 'DELETE',
          body: form,
        });
      } catch (error) {
        throw new AttachmentError(saved.id, error);
      }
    }
    return saved;
  });
}

export function useDiscardContent(path: ContentPath | 'achievements') {
  return useChange(MINE, (id: string) =>
    browserApi<void>(`/me/${path}/${id}`, { method: 'DELETE' }),
  );
}

export function useReviewedContent<T>(path: ContentPath, id: string) {
  return useQuery({
    queryKey: [...QUEUE, path, id],
    queryFn: () => browserApi<T>(`/admin/${path}/${id}`),
  });
}

export function useEditContent(path: ContentPath, id: string) {
  return useChange(QUEUE, (body: object) =>
    browserApi<unknown>(`/admin/${path}/${id}`, { method: 'PUT', body }),
  );
}
