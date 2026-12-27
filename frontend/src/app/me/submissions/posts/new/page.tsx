import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PostEditor } from '@/features/posts/components/post-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Write a post',
  robots: { index: false, follow: false },
};

/** POST-01. */
export default async function NewPostPage() {
  if (!(await getAccessToken())) {
    redirect('/login?next=/me/submissions/posts/new');
  }
  return (
    <EditorPage
      title="Write a post"
      lead="Keep it as a draft as long as you like. A reviewer reads it before it appears."
    >
      <PostEditor />
    </EditorPage>
  );
}
