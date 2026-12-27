'use client';

import {
  CircleAlert,
  CircleCheck,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  X,
} from 'lucide-react';
import { type DragEvent, useId, useRef, useState } from 'react';
import { Button, buttonClassName } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  type PhotoUpload,
  usePhotoUploads,
} from '../../hooks/use-photo-uploads';
import { MAX_PHOTO_MB, PHOTO_TYPES } from '../../upload';

const STATUS_TEXT = {
  waiting: 'Waiting',
  sending: 'Sending',
  checking: 'Checking',
  done: 'Added',
  failed: 'Not added',
  refused: 'Not added',
} as const;

/** GAL-05: drop many photos at once, or choose them; each shows how far it is. */
export function PhotoUploader({ albumId }: { albumId: string }) {
  const { uploads, isBusy, add, retry, remove } = usePhotoUploads(albumId);
  const [isOver, setIsOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const done = uploads.filter(({ status }) => status === 'done').length;

  const take = (files: FileList | null) => {
    if (files && files.length > 0) void add([...files]);
  };
  const onDrag = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(event.type === 'dragover');
  };
  return (
    <div className="flex flex-col gap-md">
      <div
        onDragOver={onDrag}
        onDragLeave={onDrag}
        onDrop={(event) => {
          onDrag(event);
          take(event.dataTransfer.files);
        }}
        className={cn(
          'flex flex-col items-center gap-sm rounded-md border-2 border-dashed px-lg py-2xl text-center transition-[background-color,border-color] duration-fast ease-out',
          isOver
            ? 'border-primary-500 bg-primary-50 text-on-primary'
            : 'border-border bg-surface-card text-primary',
        )}
      >
        <ImagePlus
          aria-hidden
          strokeWidth={1.5}
          className={cn(
            'size-6 text-primary-500 transition-[translate] duration-base ease-out',
            isOver && 'text-on-primary motion-safe:-translate-y-1',
          )}
        />
        <p className="type-h4">Drop photos here</p>
        <p id={hintId} className="type-small">
          PNG, JPEG or WebP, up to {MAX_PHOTO_MB} MB each. Location and camera
          details are removed.
        </p>
        <input
          ref={input}
          type="file"
          multiple
          accept={PHOTO_TYPES.join(',')}
          aria-label="Photos to add"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            take(event.target.files);
            // So the same file can be chosen again.
            event.target.value = '';
          }}
        />
        <Button
          variant="secondary"
          aria-describedby={hintId}
          onClick={() => input.current?.click()}
        >
          Choose photos
        </Button>
      </div>
      <p role="status" className="type-small text-secondary empty:hidden">
        {uploads.length > 0 &&
          `${done} of ${uploads.length} added${isBusy ? '. Keep this page open.' : '.'}`}
      </p>
      {uploads.length > 0 && (
        <ul
          aria-label="Uploads"
          className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto rounded-md border border-border bg-surface-card"
        >
          {uploads.map((upload) => (
            <UploadRow
              key={upload.key}
              upload={upload}
              onRetry={() => retry(upload.key)}
              onRemove={() => remove(upload.key)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function UploadRow({
  upload,
  onRetry,
  onRemove,
}: {
  upload: PhotoUpload;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const { name, status, progress, error } = upload;
  const bad = status === 'failed' || status === 'refused';
  const Icon =
    status === 'done' ? CircleCheck : bad ? CircleAlert : LoaderCircle;
  const percent = Math.round(progress * 100);
  return (
    <li className="flex items-center gap-md px-md py-sm">
      <Icon
        aria-hidden
        strokeWidth={1.5}
        className={cn(
          'size-5 shrink-0',
          status === 'done' && 'text-success-500',
          bad && 'text-danger-500',
          (status === 'sending' || status === 'checking') &&
            'text-secondary motion-safe:animate-spin',
          status === 'waiting' && 'text-muted',
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <p className="truncate type-body text-primary">{name}</p>
        {status === 'sending' ? (
          <div
            role="progressbar"
            aria-label={`Sending ${name}`}
            aria-valuenow={percent}
            className="h-1 overflow-hidden rounded-pill bg-border"
          >
            <div
              className="h-full origin-left bg-primary-500 transition-[scale] duration-fast ease-out"
              style={{ scale: `${progress} 1` }}
            />
          </div>
        ) : (
          <p
            className={cn(
              'type-small',
              bad ? 'text-danger-500' : 'text-secondary',
            )}
          >
            {error ?? STATUS_TEXT[status]}
          </p>
        )}
      </div>
      {status === 'failed' && (
        <Button
          variant="secondary"
          aria-label={`Try ${name} again`}
          onClick={onRetry}
        >
          <RotateCcw aria-hidden strokeWidth={1.5} className="size-4" />
          Try again
        </Button>
      )}
      {status !== 'checking' && (
        <button
          type="button"
          aria-label={
            status === 'done' || status === 'refused'
              ? `Hide ${name}`
              : `Cancel ${name}`
          }
          onClick={onRemove}
          className={buttonClassName('ghost', undefined, 'icon')}
        >
          <X aria-hidden strokeWidth={1.5} className="size-5" />
        </button>
      )}
    </li>
  );
}
