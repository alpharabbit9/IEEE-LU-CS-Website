import Image from 'next/image';
import { NetworkMotif } from '@/components/shared/network-motif';
import { cn } from '@/lib/utils';

/** Fills its (relative) parent with the banner, or with the route drawing while there is none. */
export function EventBanner({
  bannerUrl,
  sizes,
  className,
  priority = false,
}: {
  bannerUrl: string | null;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  if (!bannerUrl) {
    return (
      <span
        aria-hidden
        className={cn('inverse-surface absolute inset-0 block', className)}
      >
        <NetworkMotif name="route" still />
      </span>
    );
  }
  return (
    // The title always stands beside it, so the picture itself is decoration.
    <Image
      src={bannerUrl}
      alt=""
      fill
      sizes={sizes}
      preload={priority}
      className={cn('object-cover', className)}
    />
  );
}
