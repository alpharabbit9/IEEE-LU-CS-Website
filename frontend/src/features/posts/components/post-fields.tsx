'use client';

import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { TagInput } from '@/components/shared/tag-input';
import { FormField } from '@/components/ui/form';
import { SelectField } from '@/components/ui/select-field';
import { Skeleton } from '@/components/ui/skeleton';
import { browserApi } from '@/lib/api/browser-client';
import { MAX_TAGS, type PostValues } from '../schema';
import type { PostType } from '../types';

/** The editor is by far the heaviest part of the site, so only people who write download it. */
const ArticleField = dynamic(
  () => import('@/components/shared/article-field'),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-xs">
        <span className="sr-only" role="status">
          Loading the editor…
        </span>
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-96 w-full" />
      </div>
    ),
  },
);

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.set('file', file);
  const { url } = await browserApi<{ url: string }>('/me/posts/images', {
    method: 'POST',
    body: form,
  });
  return url;
}

/** The fields of a post, for its author and for reviewers alike (POST-01..03). */
export function PostFields({ form }: { form: UseFormReturn<PostValues> }) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const { data: types = [], isError } = useQuery({
    queryKey: ['post-types'],
    queryFn: () => browserApi<PostType[]>('/posts/types'),
    staleTime: 5 * 60_000,
  });
  return (
    <>
      <FormField
        label="Title"
        maxLength={160}
        autoComplete="off"
        error={errors.title?.message}
        {...register('title')}
      />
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
      <Controller
        name="body"
        control={control}
        render={({ field }) => (
          <ArticleField
            id="post-body"
            label="Text"
            error={errors.body?.message}
            value={field.value}
            onChange={field.onChange}
            uploadImage={uploadImage}
          />
        )}
      />
      <Controller
        name="tags"
        control={control}
        render={({ field }) => (
          <TagInput
            id="post-tags"
            label="Tags (optional)"
            hint="Press Enter after each one, for example “Robotics”."
            error={errors.tags?.message}
            max={MAX_TAGS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
    </>
  );
}
