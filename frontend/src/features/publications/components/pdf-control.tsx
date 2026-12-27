'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileLock2, FileText } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { submissionErrorMessage } from '@/features/submissions/error-messages';
import { browserApi } from '@/lib/api/browser-client';
import type { PublicationRecord } from '../types';

/** PUB-04: look at the attached PDF, and say whether visitors may have it. */
export function PdfControl({
  publication: { id, pdfRedistributionConfirmed: isShared },
  canConfirm,
}: {
  publication: PublicationRecord;
  canConfirm: boolean;
}) {
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const confirm = useMutation({
    mutationFn: (confirmed: boolean) =>
      browserApi(`/admin/publications/${id}/pdf-confirmation`, {
        method: 'PUT',
        body: { confirmed },
      }),
    onSettled: () =>
      client.invalidateQueries({ queryKey: ['admin', 'submissions'] }),
    onMutate: () => setError(null),
    onError: (failure) => setError(submissionErrorMessage(failure)),
  });
  // Opened at once and filled later: a browser blocks a window that comes after a wait.
  const look = async () => {
    setError(null);
    const tab = window.open('', '_blank');
    try {
      const { url } = await browserApi<{ url: string }>(
        `/admin/publications/${id}/pdf`,
      );
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (failure) {
      tab?.close();
      setError(submissionErrorMessage(failure));
    }
  };
  return (
    <div className="flex flex-col gap-md rounded-md bg-page p-md">
      <div className="flex flex-wrap items-center gap-md">
        <FileLock2
          aria-hidden
          strokeWidth={1.5}
          className="size-5 shrink-0 text-secondary"
        />
        <p className="min-w-0 flex-1 type-small text-secondary">
          {isShared
            ? 'Visitors can download the PDF while this is on the website.'
            : 'The attached PDF is private. Only reviewers can open it.'}
        </p>
        <Button variant="secondary" onClick={look}>
          <FileText aria-hidden strokeWidth={1.5} className="size-5" />
          Open the PDF
        </Button>
      </div>
      {canConfirm && (
        <div className="flex items-start gap-md border-t border-border pt-md">
          <Switch
            id="pdf-confirmed"
            checked={confirm.isPending ? confirm.variables : isShared}
            disabled={confirm.isPending}
            aria-describedby="pdf-confirmed-hint"
            onCheckedChange={(next) => confirm.mutate(next)}
          />
          <div className="flex flex-col gap-xs">
            <Label htmlFor="pdf-confirmed">
              The publisher allows us to share this PDF
            </Label>
            <p id="pdf-confirmed-hint" className="type-small text-muted">
              Check the publisher’s policy first. Your name goes into the
              activity log.
            </p>
          </div>
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </div>
  );
}
