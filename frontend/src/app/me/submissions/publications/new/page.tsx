import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentMember } from '@/features/auth/current-member';
import { PublicationEditor } from '@/features/publications/components/publication-editor';
import { EditorPage } from '@/features/submissions/components/editor-page';
import { getAccessToken } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Add a publication',
  robots: { index: false, follow: false },
};

/** PUB-01. */
export default async function NewPublicationPage() {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    redirect('/login?next=/me/submissions/publications/new');
  }
  return (
    <EditorPage
      title="Add a publication"
      lead="Copy the details as they were printed: the citation is made from them."
    >
      <PublicationEditor me={await currentMember(accessToken)} />
    </EditorPage>
  );
}
