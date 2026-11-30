'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { describeEntry, formatWhen } from '../labels';
import type { AuditEntry } from '../types';

interface AuditTableProps {
  entries: readonly AuditEntry[];
  onOpen: (entry: AuditEntry) => void;
}

/** One row per change; the sentence opens the details panel (ADM-01). */
export function AuditTable({ entries, onOpen }: AuditTableProps) {
  return (
    <Table label="Activity log">
      <TableHead>
        <TableRow>
          <TableHeaderCell>When</TableHeaderCell>
          <TableHeaderCell>Who</TableHeaderCell>
          <TableHeaderCell>What happened</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="whitespace-nowrap text-secondary">
              <time dateTime={entry.createdAt}>
                {formatWhen(entry.createdAt)}
              </time>
            </TableCell>
            <TableCell>{entry.actor.name}</TableCell>
            <TableCell>
              <button
                type="button"
                onClick={() => onOpen(entry)}
                className="text-left font-medium text-primary underline decoration-border underline-offset-4 transition-colors duration-fast hover:decoration-current"
              >
                {describeEntry(entry)}
              </button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
