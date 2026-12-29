'use client';

import Image, { type ImageProps } from 'next/image';
import { useCallback, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * A decorative picture that fills its parent. The parent's quiet fill (`bg-border`) shows while it
 * loads, and stays when it cannot be loaded.
 */
export function Photo({
  src,
  className,
  ...props
}: Omit<ImageProps, 'alt' | 'fill' | 'onError'>) {
  const [hasFailed, setHasFailed] = useState(false);
  // It may have failed before the script was there to hear of it.
  const check = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth === 0) setHasFailed(true);
  }, []);
  if (hasFailed) return null;
  return (
    <Image
      ref={check}
      src={src}
      alt=""
      fill
      onError={() => setHasFailed(true)}
      className={cn('object-cover', className)}
      {...props}
    />
  );
}
