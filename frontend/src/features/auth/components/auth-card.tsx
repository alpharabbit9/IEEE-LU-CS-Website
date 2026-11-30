import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** The shared frame of the sign-in, sign-up and password pages. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <section
      aria-labelledby="auth-title"
      className="rounded-md border border-border bg-surface-card p-lg shadow-sm"
    >
      <h1 id="auth-title" className="type-h2 text-primary">
        {title}
      </h1>
      {description && (
        <p className="mt-sm type-body text-secondary">{description}</p>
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
