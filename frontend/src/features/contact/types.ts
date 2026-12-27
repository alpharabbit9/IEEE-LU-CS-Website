export type ContactStatus = 'NEW' | 'READ' | 'RESOLVED' | 'SPAM';

/** `GET /admin/contact-messages` */
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  handledBy: string | null;
  handledAt: string | null;
  createdAt: string;
}

export interface ContactMessageList {
  items: ContactMessage[];
  total: number;
  page: number;
  pageSize: number;
}

export const STATUS_LABELS: Record<ContactStatus, string> = {
  NEW: 'New',
  READ: 'Read',
  RESOLVED: 'Resolved',
  SPAM: 'Spam',
};
