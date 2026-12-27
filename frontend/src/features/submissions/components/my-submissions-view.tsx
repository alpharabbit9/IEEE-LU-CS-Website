'use client';

import {
  BookMarked,
  FileText,
  Lightbulb,
  type LucideIcon,
  MessageSquareText,
  Send,
  Trophy,
} from 'lucide-react';
import Link from 'next/link';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyList } from '@/components/shared/empty-list';
import { IconTile } from '@/components/shared/icon-tile';
import { PageHeader } from '@/components/shared/page-header';
import { Reveal } from '@/components/shared/reveal';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClassName } from '@/components/ui/button';
import { CARD, CARD_LINK } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ToastProvider, useNotify } from '@/components/ui/toast';
import { MyAchievementDialog } from '@/features/achievements/components/my-achievement-dialog';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { submissionErrorMessage } from '../error-messages';
import {
  useAchievementVisibility,
  useMyAchievement,
  useMySubmissions,
} from '../hooks/use-my-submissions';
import { type ContentPath, useDiscardContent } from '../hooks/use-content';
import { CONTENT_LABELS, type ContentType, type MySubmission } from '../types';
import { SubmissionStatusBadge } from './submission-status-badge';

/** `/me/submissions` (SUB-03): everything the member wrote, where it stands and what to do next. */
export function MySubmissionsView() {
  return (
    <ToastProvider>
      <List />
    </ToastProvider>
  );
}

/** Kinds that are written on a page of their own; an achievement fits into a dialog. */
const PAGES = {
  POST: {
    path: 'posts',
    icon: FileText,
    action: 'Write a post',
    text: 'An article, a report or something you learned',
  },
  PROJECT: {
    path: 'projects',
    icon: Lightbulb,
    action: 'Show a project',
    text: 'Something you built, alone or as a team',
  },
  PUBLICATION: {
    path: 'publications',
    icon: BookMarked,
    action: 'Add a publication',
    text: 'A paper, a poster, a preprint or a thesis',
  },
} as const satisfies Partial<
  Record<
    ContentType,
    { path: string; icon: LucideIcon; action: string; text: string }
  >
>;

const TILE = cn(
  CARD,
  CARD_LINK,
  'group flex w-full items-center gap-md p-md text-left',
);

function TileContent({
  icon: Icon,
  action,
  text,
}: {
  icon: LucideIcon;
  action: string;
  text: string;
}) {
  return (
    <>
      <IconTile className="transition-[rotate] duration-base ease-out motion-safe:group-hover:-rotate-6">
        <Icon aria-hidden strokeWidth={1.5} className="size-6" />
      </IconTile>
      <span className="flex min-w-0 flex-col">
        <span className="type-body font-medium text-primary">{action}</span>
        <span className="type-small text-secondary">{text}</span>
      </span>
    </>
  );
}

function List() {
  const { data, isPending, isError } = useMySubmissions();
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="My submissions">
        Share what you do. A reviewer reads it, and once approved it appears on
        the website and on your profile.
      </PageHeader>
      <ul className="grid gap-md sm:grid-cols-2">
        <li className="flex">
          <MyAchievementDialog
            trigger={
              <button type="button" className={TILE}>
                <TileContent
                  icon={Trophy}
                  action="Add an achievement"
                  text="A prize, a certificate or a first place"
                />
              </button>
            }
          />
        </li>
        {Object.values(PAGES).map(({ path, ...tile }) => (
          <li key={path} className="flex">
            <Link href={`/me/submissions/${path}/new`} className={TILE}>
              <TileContent {...tile} />
            </Link>
          </li>
        ))}
      </ul>
      {isPending && (
        <div className="flex flex-col gap-md">
          <span className="sr-only" role="status">
            Loading your submissions…
          </span>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
      {isError && (
        <Alert variant="error">
          We could not load your submissions. Try again in a moment.
        </Alert>
      )}
      {data?.length === 0 && (
        <EmptyList icon={Send}>
          Nothing here yet. Choose above what you want to share first.
        </EmptyList>
      )}
      {data && data.length > 0 && (
        <ul className="flex flex-col gap-md">
          {data.map((submission, index) => (
            <Reveal as="li" key={submission.id} index={Math.min(index, 4)}>
              <Item submission={submission} />
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}

function Item({ submission }: { submission: MySubmission }) {
  const { contentId, contentType, title, status, feedback } = submission;
  const editable = status === 'DRAFT' || status === 'RETURNED';
  const edit = status === 'RETURNED' ? 'Edit and resubmit' : 'Continue';
  const path = contentType === 'ACHIEVEMENT' ? null : PAGES[contentType].path;
  return (
    <article className={cn(CARD, 'flex flex-col gap-md p-lg')}>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex min-w-0 flex-col gap-xs">
          <h2 className="type-h4 break-words text-primary">{title}</h2>
          <p className="type-small text-muted tabular-nums">
            {CONTENT_LABELS[contentType]} ·{' '}
            {submission.submittedAt
              ? `submitted ${formatWhen(submission.submittedAt)}`
              : `saved ${formatWhen(submission.updatedAt)}`}
          </p>
        </div>
        <SubmissionStatusBadge status={status} />
      </div>
      {feedback && (status === 'RETURNED' || status === 'REJECTED') && (
        <div className="flex gap-md rounded-sm bg-page px-md py-sm">
          <MessageSquareText
            aria-hidden
            strokeWidth={1.5}
            className="mt-xs size-5 shrink-0 text-secondary"
          />
          <div className="flex min-w-0 flex-col gap-xs">
            <p className="type-small font-medium text-primary">
              Note from the reviewer
            </p>
            <p className="type-body break-words whitespace-pre-wrap text-secondary">
              {feedback}
            </p>
          </div>
        </div>
      )}
      {editable && (
        <div className="flex flex-wrap gap-sm">
          {path ? (
            <Link
              href={`/me/submissions/${path}/${contentId}`}
              className={buttonClassName('secondary')}
            >
              {edit}
              <span className="sr-only">: {title}</span>
            </Link>
          ) : (
            <MyAchievementDialog
              id={contentId}
              trigger={<Button variant="secondary">{edit}</Button>}
            />
          )}
          {status === 'DRAFT' && (
            <Discard
              path={path ?? 'achievements'}
              id={contentId}
              title={title}
            />
          )}
        </div>
      )}
      {status === 'APPROVED' && !path && (
        <Visibility id={contentId} title={title} />
      )}
    </article>
  );
}

function Discard({
  path,
  id,
  title,
}: {
  path: ContentPath | 'achievements';
  id: string;
  title: string;
}) {
  const discard = useDiscardContent(path);
  const notify = useNotify();
  return (
    <ConfirmDialog
      trigger={<Button variant="ghost">Discard</Button>}
      title="Discard this draft?"
      text={`“${title}” was never submitted. It cannot be brought back.`}
      confirm="Discard draft"
      destructive
      onConfirm={async () => {
        await discard.mutateAsync(id);
        notify('Draft discarded', title);
      }}
      errorMessage={submissionErrorMessage}
    />
  );
}

/** PRIV-04: the member decides for each achievement whether visitors see it. */
function Visibility({ id, title }: { id: string; title: string }) {
  const { data } = useMyAchievement(id);
  const change = useAchievementVisibility(id);
  const switchId = `visible-${id}`;
  if (!data) return <Skeleton className="h-6 w-60" />;
  return (
    <div className="flex flex-col gap-sm">
      <div className="flex items-center gap-md">
        <Switch
          id={switchId}
          checked={change.isPending ? change.variables : data.isPublic}
          disabled={change.isPending}
          onCheckedChange={(isPublic) => change.mutate(isPublic)}
        />
        <Label htmlFor={switchId}>
          Show on the website<span className="sr-only">: {title}</span>
        </Label>
      </div>
      {change.isError && (
        <Alert variant="error">{submissionErrorMessage(change.error)}</Alert>
      )}
    </div>
  );
}
