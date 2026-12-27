import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconTile } from '@/components/shared/icon-tile';
import { CARD } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AuthCardProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** The shared frame of the sign-in, sign-up and password pages. */
export function AuthCard({
  icon: Icon,
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className={cn(CARD, 'p-lg shadow-md lg:p-xl')}
    >
      <IconTile className="mb-md">
        <Icon strokeWidth={1.5} />
      </IconTile>
      <h1 id="auth-title" className="type-h2 text-primary">
        {title}
      </h1>
      {description && (
        <p className="mt-xs max-w-[65ch] type-body text-secondary">
          {description}
        </p>
      )}
      <div className="mt-lg">{children}</div>
      {footer && (
        <div className="mt-lg border-t border-border pt-md type-small text-secondary">
          {footer}
        </div>
      )}
    </section>
  );
}
