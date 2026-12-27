'use client';

import { ImageUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { FILE_INPUT } from '@/components/ui/input';

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export type ImageChoice =
  { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; file: File };

/** A first look at a chosen file; the API reads its content before accepting it. */
export function imageProblem(file: File, maxMegabytes: number): string | null {
  if (!IMAGE_TYPES.includes(file.type)) {
    return 'Choose a PNG, JPEG or WebP picture.';
  }
  if (file.size > maxMegabytes * 1024 * 1024) {
    return `This picture is larger than ${maxMegabytes} MB. Choose a smaller one.`;
  }
  return null;
}

/** How the picture will be cropped where it is shown. */
const SHAPES = {
  logo: {
    box: 'h-24 sm:w-40 p-sm',
    image: 'max-h-full max-w-full object-contain',
  },
  square: { box: 'size-32', image: 'size-full object-cover' },
  banner: { box: 'aspect-video sm:w-64', image: 'size-full object-cover' },
} as const;

interface ImageFieldProps {
  id: string;
  /** What the picture is: "Logo", "Photo", "Banner". */
  label: string;
  hint?: string;
  shape: keyof typeof SHAPES;
  maxMegabytes: number;
  /** The saved picture, when there is one. */
  savedUrl: string | null;
  choice: ImageChoice;
  onChange: (choice: ImageChoice) => void;
}

/** Picks, previews and removes a picture. Nothing is uploaded until the form is saved. */
export function ImageField({
  id,
  label,
  hint,
  shape,
  maxMegabytes,
  savedUrl,
  choice,
  onChange,
}: ImageFieldProps) {
  const noun = label.toLowerCase();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const clear = () => {
    setPreview(null);
    if (input.current) input.current.value = '';
    onChange(
      choice.kind === 'replace' || !savedUrl
        ? { kind: 'keep' }
        : { kind: 'remove' },
    );
  };
  const choose = (file: File | undefined) => {
    if (!file) return;
    const found = imageProblem(file, maxMegabytes);
    setProblem(found);
    if (found) {
      // A refused file must not leave an earlier choice looking like the current one.
      if (choice.kind === 'replace') clear();
      return;
    }
    setPreview(URL.createObjectURL(file));
    onChange({ kind: 'replace', file });
  };

  const shown =
    choice.kind === 'replace'
      ? preview
      : choice.kind === 'keep'
        ? savedUrl
        : null;

  return (
    <div className="flex flex-col gap-xs">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-col gap-md sm:flex-row sm:items-center">
        <div
          className={cn(
            'flex w-full shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-surface-card',
            SHAPES[shape].box,
          )}
        >
          {shown ? (
            // A local preview or an already small stored file: nothing for next/image to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown}
              alt={`${label} preview`}
              className={SHAPES[shape].image}
            />
          ) : (
            <ImageUp
              aria-hidden
              strokeWidth={1.5}
              className="size-6 text-muted"
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start gap-sm">
          <input
            ref={input}
            id={id}
            type="file"
            accept={IMAGE_TYPES.join(',')}
            aria-describedby={`${id}-hint ${id}-error`}
            aria-invalid={problem ? true : undefined}
            onChange={(event) => choose(event.target.files?.[0])}
            className={FILE_INPUT}
          />
          {shown && (
            <Button
              variant="ghost"
              className="px-sm"
              onClick={() => {
                setProblem(null);
                clear();
              }}
            >
              {choice.kind === 'replace'
                ? 'Undo this choice'
                : `Remove ${noun}`}
            </Button>
          )}
        </div>
      </div>
      <p id={`${id}-hint`} className="type-small text-muted">
        PNG, JPEG or WebP, up to {maxMegabytes} MB.{hint && ` ${hint}`}
      </p>
      <p
        id={`${id}-error`}
        aria-live="polite"
        className="type-small text-danger-500"
      >
        {problem}
      </p>
    </div>
  );
}
