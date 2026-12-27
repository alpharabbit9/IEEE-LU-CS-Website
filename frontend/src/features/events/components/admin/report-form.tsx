'use client';

import { FileText } from 'lucide-react';
import { useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { RichTextField } from '@/components/shared/rich-text-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useNotify } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { eventErrorMessage } from '../../error-messages';
import { useChangeEvents } from '../../hooks/use-events';
import type { AdminEvent } from '../../types';
import { FILE_INPUT } from '@/components/ui/input';

const MAX_MEGABYTES = 10;

/** What happened (EVT-10): a text, a PDF, or both. */
export function ReportForm({ event }: { event: AdminEvent }) {
  const [text, setText] = useState(event.reportContent ?? '');
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents();
  const notify = useNotify();

  const save = async () => {
    setError(null);
    try {
      const saved = await change.mutateAsync({
        path: `/${event.id}`,
        method: 'PATCH',
        body: { reportContent: text || null },
      });
      setText(saved?.reportContent ?? '');
      notify('Report saved', event.title);
    } catch (caught) {
      setError(eventErrorMessage(caught));
    }
  };

  return (
    <section className={cn(CARD, 'flex flex-col gap-lg p-lg')}>
      <div className="flex flex-col gap-xs">
        <h2 className="type-h3 text-primary">Report</h2>
        <p className="type-body text-secondary">
          Shown on the event page as “How it went” as soon as you save it.
        </p>
      </div>
      <RichTextField
        id="event-report"
        label="What happened"
        value={text}
        onChange={setText}
      />
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
      <Button className="self-start" loading={change.isPending} onClick={save}>
        {change.isPending ? 'Saving…' : 'Save report'}
      </Button>
      <PdfField event={event} />
    </section>
  );
}

/** Uploaded as soon as it is chosen, because there is nothing else to fill in. */
function PdfField({ event }: { event: AdminEvent }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const change = useChangeEvents();
  const notify = useNotify();
  const path = `/${event.id}/report-file`;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_MEGABYTES * 1024 * 1024) {
      setError(`This file is larger than ${MAX_MEGABYTES} MB.`);
    } else {
      try {
        await change.mutateAsync({ path, method: 'POST', file });
        notify('PDF uploaded', file.name);
      } catch (caught) {
        setError(eventErrorMessage(caught));
      }
    }
    if (input.current) input.current.value = '';
  };

  return (
    <div className="flex flex-col gap-sm border-t border-border pt-lg">
      <Label htmlFor="event-report-file">Report as a PDF</Label>
      {event.reportFileUrl && (
        <div className="flex flex-wrap items-center gap-md">
          <a
            href={event.reportFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-sm type-body font-medium text-primary underline decoration-primary-500 underline-offset-4"
          >
            <FileText aria-hidden strokeWidth={1.5} className="size-5" />
            Open the current PDF
          </a>
          <ConfirmDialog
            destructive
            trigger={<Button variant="ghost">Remove PDF</Button>}
            title="Remove the PDF report?"
            text="The file is deleted. You can upload another one."
            confirm="Remove PDF"
            errorMessage={eventErrorMessage}
            onConfirm={async () => {
              await change.mutateAsync({ path, method: 'DELETE' });
              notify('PDF removed');
            }}
          />
        </div>
      )}
      <input
        ref={input}
        id="event-report-file"
        type="file"
        accept="application/pdf"
        disabled={change.isPending}
        aria-describedby="event-report-file-hint event-report-file-error"
        onChange={({ target }) => upload(target.files?.[0])}
        className={FILE_INPUT}
      />
      <p id="event-report-file-hint" className="type-small text-muted">
        {change.isPending
          ? 'Uploading…'
          : `A PDF up to ${MAX_MEGABYTES} MB. It is uploaded when you choose it.`}
      </p>
      <p
        id="event-report-file-error"
        aria-live="polite"
        className="type-small text-danger-500 empty:hidden"
      >
        {error}
      </p>
    </div>
  );
}
