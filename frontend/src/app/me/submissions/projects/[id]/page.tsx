import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProjectEditor } from '@/features/projects/components/project-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Edit project',
  robots: { index: false, follow: false },
};

/** SUB-03: goes on with a draft, or with a project that came back. */
export default async function EditProjectPage({
  params,
}: PageProps<'/me/submissions/projects/[id]'>) {
  const { id } = await params;
  if (!(await getAccessToken())) {
    redirect(`/login?next=/me/submissions/projects/${encodeURIComponent(id)}`);
  }
  return (
    <EditorPage
      title="Edit project"
      lead="Save as often as you like, then submit it for review."
    >
      <ProjectEditor id={id} />
    </EditorPage>
  );
}
