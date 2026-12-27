import type { ReactNode } from 'react';

/** Title, one line on what the page is for, and its main action: the top of a dashboard or /me page. */
export function PageHeader({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between sm:gap-lg">
      <div className="flex min-w-0 flex-col gap-xs">
        <h1 className="type-h1 break-words text-primary">{title}</h1>
        {children && (
          <p className="max-w-[65ch] type-body text-secondary">{children}</p>
        )}
      </div>
      {action && (
        <div className="flex shrink-0 flex-wrap items-center gap-sm">
          {action}
        </div>
      )}
    </div>
  );
}
