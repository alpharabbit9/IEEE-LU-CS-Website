import type { SubmissionStatus } from '@/features/submissions/types';

export interface AchievementCategory {
  id: string;
  slug: string;
  name: string;
}

/** Backend `PublicAchievementDto`. */
export interface PublicAchievement {
  id: string;
  title: string;
  category: { slug: string; name: string };
  rank: string | null;
  issuer: string | null;
  eventName: string | null;
  achievementDate: string;
  description: string | null;
  /** Only while that project is public. */
  project: { slug: string; title: string } | null;
}

export interface AchievementCardData extends PublicAchievement {
  author: { slug: string; fullName: string; photoUrl: string | null };
}

export interface AchievementList {
  items: AchievementCardData[];
  nextCursor: string | null;
  total: number;
}

interface NamedFilter {
  slug: string;
  name: string;
}

export interface AchievementFilters {
  years: number[];
  categories: NamedFilter[];
  members: NamedFilter[];
}

/** Backend `AchievementRecordDto`: for its author and for reviewers. */
export interface AchievementRecord {
  id: string;
  title: string;
  category: AchievementCategory;
  rank: string | null;
  issuer: string | null;
  eventName: string | null;
  achievementDate: string;
  description: string | null;
  proofUrl: string | null;
  hasProofFile: boolean;
  project: { id: string; title: string } | null;
  memberId: string;
  status: SubmissionStatus;
}

export interface MyAchievement extends AchievementRecord {
  submissionId: string;
  feedback: string | null;
  isPublic: boolean;
}
