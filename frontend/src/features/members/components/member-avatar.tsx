import Image from 'next/image';
import { cn } from '@/lib/utils';
import { initials } from '../member-text';

/** The member's photo, or their initials. The name always stands beside it, so it is decorative. */
export function MemberAvatar({
  name,
  photoUrl,
  sizes,
  className,
  priority = false,
}: {
  name: string;
  photoUrl: string | null;
  sizes: string;
  /** Sets the size and the text size of the initials. */
  className: string;
  priority?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden bg-primary-50 text-on-primary',
        className,
      )}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
