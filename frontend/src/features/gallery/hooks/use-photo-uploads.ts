'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { galleryErrorMessage } from '../error-messages';
import {
  finishPhoto,
  forgetUpload,
  photoProblem,
  putFile,
  requestTickets,
  type Ticket,
  TICKETS_PER_REQUEST,
} from '../upload';
import { useRefreshGallery } from './use-gallery';

const AT_ONCE = 3;

export type UploadStatus =
  'waiting' | 'sending' | 'checking' | 'done' | 'failed' | 'refused';

export interface PhotoUpload {
  key: string;
  name: string;
  status: UploadStatus;
  /** 0 to 1. */
  progress: number;
  error: string | null;
}

interface Job {
  file: File;
  ticket: Ticket | null;
  /** Its place in the album, given with the first ticket: a retry keeps it. */
  order: number | null;
  /** The file is in storage; only the check is missing. */
  sent: boolean;
  stop: AbortController;
}

/** Sends many photos, a few at a time; one that fails neither stops nor moves the others. */
export function usePhotoUploads(albumId: string) {
  const [uploads, setUploads] = useState<PhotoUpload[]>([]);
  const jobs = useRef(new Map<string, Job>());
  const queue = useRef<string[]>([]);
  const running = useRef(0);
  const refresh = useRefreshGallery();
  const latestRefresh = useRef(refresh);
  useEffect(() => {
    latestRefresh.current = refresh;
  });

  const patch = useCallback((key: string, change: Partial<PhotoUpload>) => {
    setUploads((all) =>
      all.map((one) => (one.key === key ? { ...one, ...change } : one)),
    );
  }, []);

  const send = useCallback(
    async (key: string) => {
      const job = jobs.current.get(key);
      if (!job) return;
      try {
        if (!job.ticket) {
          const { uploads: tickets, firstOrder } = await requestTickets(
            albumId,
            1,
          );
          job.ticket = tickets[0];
          job.order ??= firstOrder;
        }
        if (!job.sent) {
          patch(key, { status: 'sending', progress: 0, error: null });
          await putFile(
            job.ticket.url,
            job.file,
            (progress) => patch(key, { progress }),
            job.stop.signal,
          );
          job.sent = true;
        }
        patch(key, { status: 'checking', progress: 1, error: null });
        await finishPhoto(albumId, job.ticket.uploadId, job.order ?? 0);
        jobs.current.delete(key);
        patch(key, { status: 'done' });
      } catch (error) {
        // Cancelled: it is already gone from the list.
        if (!jobs.current.has(key)) return;
        // The address works once, so a file that did not arrive needs a new one.
        if (!job.sent) job.ticket = null;
        patch(key, { status: 'failed', error: galleryErrorMessage(error) });
      }
    },
    [albumId, patch],
  );

  const pump = useCallback(() => {
    const next = () => {
      const key = queue.current.shift();
      if (key === undefined) {
        if (running.current === 0) void latestRefresh.current();
        return;
      }
      running.current += 1;
      void send(key).finally(() => {
        running.current -= 1;
        next();
      });
    };
    while (running.current < AT_ONCE && queue.current.length > 0) next();
  }, [send]);

  const add = useCallback(
    async (files: readonly File[]) => {
      const added = files.map((file) => ({
        file,
        key: crypto.randomUUID(),
        problem: photoProblem(file),
      }));
      setUploads((all) => [
        // What is finished makes room for the new ones.
        ...all.filter(({ status }) => status !== 'done'),
        ...added.map(({ file, key, problem }) => ({
          key,
          name: file.name,
          status: problem ? ('refused' as const) : ('waiting' as const),
          progress: 0,
          error: problem,
        })),
      ]);
      const good = added.filter(({ problem }) => problem === null);
      for (const { key, file } of good) {
        jobs.current.set(key, {
          file,
          ticket: null,
          order: null,
          sent: false,
          stop: new AbortController(),
        });
      }
      for (let at = 0; at < good.length; at += TICKETS_PER_REQUEST) {
        const some = good.slice(at, at + TICKETS_PER_REQUEST);
        try {
          const { uploads: tickets, firstOrder } = await requestTickets(
            albumId,
            some.length,
          );
          some.forEach(({ key }, index) => {
            const job = jobs.current.get(key);
            if (!job) return;
            job.ticket = tickets[index];
            // `at` too: the photos of the earlier requests are not in the album yet.
            job.order = firstOrder + at + index;
            queue.current.push(key);
          });
          pump();
        } catch (error) {
          for (const { key } of some) {
            patch(key, { status: 'failed', error: galleryErrorMessage(error) });
          }
        }
      }
    },
    [albumId, patch, pump],
  );

  const retry = useCallback(
    (key: string) => {
      const job = jobs.current.get(key);
      if (!job) return;
      patch(key, { status: 'waiting', progress: 0, error: null });
      queue.current.push(key);
      pump();
    },
    [patch, pump],
  );

  const remove = useCallback(
    (key: string) => {
      const job = jobs.current.get(key);
      jobs.current.delete(key);
      queue.current = queue.current.filter((one) => one !== key);
      setUploads((all) => all.filter((one) => one.key !== key));
      if (!job) return;
      job.stop.abort();
      // Best effort: what stays behind is private and shown nowhere.
      if (job.ticket) {
        void forgetUpload(albumId, job.ticket.uploadId).catch(() => undefined);
      }
    },
    [albumId],
  );

  const isBusy = uploads.some(({ status }) =>
    ['waiting', 'sending', 'checking'].includes(status),
  );
  useEffect(() => {
    if (!isBusy) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isBusy]);

  return { uploads, isBusy, add, retry, remove };
}
