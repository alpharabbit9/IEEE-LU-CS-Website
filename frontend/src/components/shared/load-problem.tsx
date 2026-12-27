import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';

/** A public page whose data could not be read: the page stays, with a plain explanation. */
export function LoadProblem({ children }: { children: ReactNode }) {
  return (
    <div className="page-container py-3xl lg:py-4xl">
      <Alert variant="error">{children}</Alert>
    </div>
  );
}
