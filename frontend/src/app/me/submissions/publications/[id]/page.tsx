import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicationEditor } from '@/features/publications/components/publication-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Edit publication',
  robots: { index: false, follow: false },
};

/** SUB-03: goes on with a draft, or with a publication that came back. */
export default async function EditPublicationPage({
  params,
}: PageProps<'/me/submissions/publications/[id]'>) {
  const { id } = await params;
  if (!(await getAccessToken())) {
    redirect(
      `/login?next=/me/submissions/publications/${encodeURIComponent(id)}`,
    );
  }
  return (
    <EditorPage
      title="Edit publication"
      lead="Save as often as you like, then submit it for review."
    >
      <PublicationEditor id={id} />
    </EditorPage>
  );
}
