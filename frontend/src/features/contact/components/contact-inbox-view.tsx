'use client';

import { Inbox } from 'lucide-react';
import { useState } from 'react';
import { EmptyList } from '@/components/shared/empty-list';
import { PageHeader } from '@/components/shared/page-header';
import { Pagination } from '@/components/shared/pagination';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/table';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatWhen } from '@/lib/dates';
import { cn } from '@/lib/utils';
import {
  MESSAGES_PAGE_SIZE,
  useChangeMessageStatus,
  useContactMessages,
} from '../hooks/use-contact-messages';
import {
  type ContactMessage,
  type ContactStatus,
  STATUS_LABELS,
} from '../types';
import { ContactMessagePanel } from './contact-message-panel';

/** `/dashboard/contact-messages` (CON-02, ADR 0015 §4). Opening a new message marks it read. */
export function ContactInboxView() {
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState<ContactStatus | ''>('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ContactMessage | null>(null);
  const search = useDebouncedValue(typed);
  const messages = useContactMessages(search, status, page);
  const change = useChangeMessageStatus();
  const { data } = messages;

  const openMessage = (message: ContactMessage) => {
    setOpen(message);
    if (message.status === 'NEW') {
      // If this fails the message simply stays new.
      change.mutate(
        { id: message.id, status: 'READ' },
        {
          onSuccess: (read) =>
            setOpen((current) => (current?.id === read.id ? read : current)),
        },
      );
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      <PageHeader title="Contact messages">
        Sent through the contact page, newest first. Select a message to read
        it.
      </PageHeader>

      <div
        role="search"
        aria-label="Filter messages"
        className={cn(CARD, 'grid gap-md p-md sm:grid-cols-2')}
      >
        <div className="flex flex-col gap-xs">
          <Label htmlFor="messages-search">Name, email or subject</Label>
          <Input
            id="messages-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex flex-col gap-xs">
          <Label htmlFor="messages-status">Status</Label>
          <NativeSelect
            id="messages-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ContactStatus | '');
              setPage(1);
            }}
          >
            <option value="">All except spam</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {messages.isPending && (
        <div className="flex flex-col gap-sm">
          <span className="sr-only" role="status">
            Loading messages…
          </span>
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {messages.isError && (
        <Alert variant="error">
          We could not load the messages. Try again in a moment.
        </Alert>
      )}
      {data?.total === 0 && (
        <EmptyList icon={Inbox}>
          {search || status
            ? 'No messages match these filters.'
            : 'No messages yet.'}
        </EmptyList>
      )}
      {data && data.items.length > 0 && (
        <>
          <MessagesTable messages={data.items} onOpen={openMessage} />
          <Pagination
            page={data.page}
            pageSize={MESSAGES_PAGE_SIZE}
            total={data.total}
            noun="messages"
            onPageChange={setPage}
          />
        </>
      )}
      <ContactMessagePanel
        message={open}
        onChange={setOpen}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}

function MessagesTable({
  messages,
  onOpen,
}: {
  messages: ContactMessage[];
  onOpen: (message: ContactMessage) => void;
}) {
  return (
    <Table label="Contact messages">
      <TableHead>
        <TableRow>
          <TableHeaderCell>Subject</TableHeaderCell>
          <TableHeaderCell>From</TableHeaderCell>
          <TableHeaderCell>Received</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {messages.map((message) => (
          <TableRow key={message.id}>
            <TableCell>
              <button
                type="button"
                onClick={() => onOpen(message)}
                className={cn(
                  'text-left text-primary underline decoration-primary-500 underline-offset-4 hover:decoration-2',
                  message.status === 'NEW' && 'font-medium',
                )}
              >
                {message.subject}
              </button>
            </TableCell>
            <TableCell>{message.name}</TableCell>
            <TableCell className="whitespace-nowrap text-secondary">
              <time dateTime={message.createdAt}>
                {formatWhen(message.createdAt)}
              </time>
            </TableCell>
            <TableCell>
              <Badge variant={message.status === 'NEW' ? 'accent' : 'neutral'}>
                {STATUS_LABELS[message.status]}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
