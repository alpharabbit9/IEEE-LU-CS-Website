import type { Byline } from '@/features/members/types';
import type { MyContent } from '@/features/submissions/hooks/use-content';
import type { SubmissionStatus } from '@/features/submissions/types';

export interface PostType {
  id: string;
  code: string;
  name: string;
}

interface Tag {
  slug: string;
  name: string;
}

/** Backend `PublicPostCardDto`. */
export interface PostCardData {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  readingTimeMinutes: number;
  publishedAt: string;
  type: { code: string; name: string };
  tags: Tag[];
  author: Byline;
}

export interface PublicPost extends PostCardData {
  /** Sanitised HTML. */
  body: string;
  related: PostCardData[];
}

export interface PostList {
  items: PostCardData[];
  nextCursor: string | null;
  total: number;
}

export interface PostFilterOptions {
  types: { code: string; name: string }[];
  tags: Tag[];
}

/** Backend `PostRecordDto`. */
export interface PostRecord {
  id: string;
  slug: string;
  title: string;
  type: PostType;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  tags: string[];
  readingTimeMinutes: number;
  status: SubmissionStatus;
}

export type MyPost = PostRecord & MyContent;
