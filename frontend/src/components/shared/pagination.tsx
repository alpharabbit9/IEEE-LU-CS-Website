'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  /** What is being counted, for the summary line ("accounts"). */
  noun: string;
}

/** Previous / next for an offset-paginated admin list, with "Showing 1–20 of 42" (ADM-03). */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  noun,
}: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-start justify-between gap-sm sm:flex-row sm:items-center"
    >
      <p className="type-small text-secondary" aria-live="polite">
        Showing {first}–{last} of {total} {noun}
      </p>
      <div className="flex items-center gap-sm">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden strokeWidth={1.5} className="size-4" />
          Previous
        </Button>
        <span className="type-small text-secondary">
          Page {page} of {pages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight aria-hidden strokeWidth={1.5} className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
