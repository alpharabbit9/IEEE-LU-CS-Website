'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { type ImageChoice, ImageField } from '@/components/shared/image-field';
import { AuthorForm } from '@/features/submissions/components/author-form';
import { LoadMyContent } from '@/features/submissions/components/load-my-content';
import { postSchema, type PostValues, toValues } from '../schema';
import type { MyPost } from '../types';
import { PostFields } from './post-fields';

/** `/me/submissions/posts/…`: write a post, or go on with one (POST-01..03, SUB-03). */
export function PostEditor({ id }: { id?: string }) {
  if (!id) return <Editor />;
  return (
    <LoadMyContent<MyPost> path="posts" id={id}>
      {(post) => <Editor saved={post} />}
    </LoadMyContent>
  );
}

function Editor({ saved }: { saved?: MyPost }) {
  const [cover, setCover] = useState<ImageChoice>({ kind: 'keep' });
  const [savedCover, setSavedCover] = useState(saved?.coverUrl ?? null);
  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: toValues(saved),
  });
  return (
    <AuthorForm
      path="posts"
      saved={saved}
      form={form}
      toBody={(values) => values}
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
        setSavedCover((stored as MyPost).coverUrl);
        setCover({ kind: 'keep' });
      }}
    >
      <PostFields form={form} />
      <ImageField
        // A new field after each save, so it shows the stored picture and forgets the chosen file.
        key={savedCover ?? 'none'}
        id="post-cover"
        label="Cover picture"
        hint="Shown on top of the post and on its card. Optional."
        shape="banner"
        maxMegabytes={6}
        savedUrl={savedCover}
        choice={cover}
        onChange={setCover}
      />
    </AuthorForm>
  );
}
