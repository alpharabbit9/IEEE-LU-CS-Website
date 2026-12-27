import type { AuditEntityType } from '../audit/audit-actions.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { SubmissionStatus } from './submission-status.js';

export type Tx = Prisma.TransactionClient;

/** Each phase that brings a content type adds it here. */
export const CONTENT_TYPES = [
  'ACHIEVEMENT',
  'POST',
  'PROJECT',
  'PUBLICATION',
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

/** What a move in the review leaves on the content itself. */
export interface ContentReview {
  reviewedBy?: string;
  publishedAt?: Date | null;
}

/**
 * What the one review workflow needs to know about a type of content (SUB-07, RD-02). The module
 * that owns the content implements it and registers itself, so the workflow depends on no content
 * type and there is no second moderation system.
 */
export interface ContentAdapter {
  readonly type: ContentType;
  /** `content_domains.code` a Department Admin needs (ROLE-02). */
  readonly domain: string;
  /** Checked at approval, and to take something off the site or put it back (NC-15). */
  readonly publishPermission: string;
  readonly auditEntity: AuditEntityType;
  /** "achievement", for messages to people. */
  readonly noun: string;
  /** Titles by content id. Content that is gone is absent. */
  titles(contentIds: readonly string[]): Promise<Map<string, string>>;
  /** Ids of content whose title contains the text. */
  idsMatching(search: string): Promise<string[]>;
  /**
   * Throws when the content is too unfinished to be sent in. A draft may be saved half-written, so
   * this is only asked at that moment.
   */
  assertComplete?(tx: Tx, contentId: string): Promise<void>;
  /** Mirrors the review state onto the content, in the same transaction (RD-09). */
  applyStatus(
    tx: Tx,
    contentId: string,
    status: SubmissionStatus,
    change: ContentReview,
  ): Promise<void>;
}
