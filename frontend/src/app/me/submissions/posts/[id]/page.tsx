import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PostEditor } from '@/features/posts/components/post-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Edit post',
  robots: { index: false, follow: false },
};

/** SUB-03: goes on with a draft, or with a post that came back. */
export default async function EditPostPage({
  params,
}: PageProps<'/me/submissions/posts/[id]'>) {
  const { id } = await params;
  if (!(await getAccessToken())) {
    redirect(`/login?next=/me/submissions/posts/${encodeURIComponent(id)}`);
  }
  return (
    <EditorPage
      title="Edit post"
      lead="Save as often as you like, then submit it for review."
    >
      <PostEditor id={id} />
    </EditorPage>
  );
}
