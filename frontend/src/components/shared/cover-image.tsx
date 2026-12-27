import Image from 'next/image';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { type MotifName, NetworkMotif } from './network-motif';

/** A 16:9 picture, or a drawn stand-in with an icon where there is none. Fills its parent. */
export function CoverImage({
  url,
  motif,
  icon,
  sizes,
  priority = false,
  className,
}: {
  url: string | null;
  motif: MotifName;
  icon: ReactNode;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (url) {
    return (
      <Image
        src={url}
        alt=""
        fill
        sizes={sizes}
        preload={priority}
        className={cn('object-cover', className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn('inverse-surface absolute inset-0 block', className)}
    >
      <span className="absolute inset-0 opacity-50">
        <NetworkMotif name={motif} still />
      </span>
      <span className="absolute bottom-md left-md flex size-12 items-center justify-center rounded-md bg-primary-500 text-on-primary">
        {icon}
      </span>
    </span>
  );
}
