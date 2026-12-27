import type { ReactNode } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { BackLink } from '@/components/ui/text-link';

/** The page around an author's editor. */
export function EditorPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <div className="animate-enter page-container py-xl lg:py-2xl">
      <div className="mx-auto flex max-w-200 flex-col gap-lg">
        <div className="flex flex-col items-start gap-sm">
          <BackLink href="/me/submissions">My submissions</BackLink>
          <PageHeader title={title}>{lead}</PageHeader>
        </div>
        {children}
      </div>
    </div>
  );
}
