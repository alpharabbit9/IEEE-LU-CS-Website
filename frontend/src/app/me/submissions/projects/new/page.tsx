import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentMember } from '@/features/auth/current-member';
import { ProjectEditor } from '@/features/projects/components/project-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Show a project',
  robots: { index: false, follow: false },
};

/** INN-01. */
export default async function NewProjectPage() {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    redirect('/login?next=/me/submissions/projects/new');
  }
  return (
    <EditorPage
      title="Show a project"
      lead="Tell visitors what it is and who made it. A reviewer reads it before it appears."
    >
      <ProjectEditor me={await currentMember(accessToken)} />
    </EditorPage>
  );
}
