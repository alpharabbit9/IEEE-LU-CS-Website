import Image from 'next/image';
import { cn } from '@/lib/utils';

interface PartnerLogoProps {
  name: string;
  logoUrl: string | null;
  /** Fixes the box, so the page never shifts while the picture loads. */
  className: string;
  sizes: string;
  /** Text size of the name shown when there is no logo. */
  wordmarkClassName?: string;
}

/** A logo fitted inside a fixed box, or the name itself while no logo has been uploaded. */
export function PartnerLogo({
  name,
  logoUrl,
  className,
  sizes,
  wordmarkClassName = 'type-h3',
}: PartnerLogoProps) {
  return (
    <span
      // Most logos are drawn for white paper; in the dark theme they keep a light tile.
      data-theme={logoUrl ? 'light' : undefined}
      className={cn(
        'relative flex items-center justify-center overflow-hidden',
        logoUrl && 'dark:rounded-sm dark:bg-surface-card',
        className,
      )}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt={`${name} logo`}
          fill
          sizes={sizes}
          className="object-contain dark:p-sm"
        />
      ) : (
        // The name is written beside every logo, so this copy stays silent.
        <span
          aria-hidden
          className={cn(
            'line-clamp-2 text-center text-balance text-secondary',
            wordmarkClassName,
          )}
        >
          {name}
        </span>
      )}
    </span>
  );
}
