import type { LinkType, MemberStatus } from './types';

export const STATUS_LABELS: Record<MemberStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  ALUMNI: 'Alumni',
  APPLICANT: 'Applicant',
};

export const LINK_LABELS: Record<LinkType, string> = {
  GITHUB: 'GitHub',
  LINKEDIN: 'LinkedIn',
  PORTFOLIO: 'Portfolio',
  RESEARCHGATE: 'ResearchGate',
  FACEBOOK: 'Facebook',
  X: 'X',
  OTHER: 'Website',
};

/** At most two letters: the first and the last word of the name. */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => /^\p{L}/u.test(word));
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => [...word][0].toUpperCase()).join('');
}

/** "CSE, batch 54", or whichever part is known. */
export function placeText(
  department: string | null,
  batch: string | null,
): string | null {
  const parts = [department, batch && `batch ${batch}`].filter(Boolean);
  if (parts.length === 0) return null;
  const text = parts.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "2023 to 2026", or "Since 2023" while it goes on; null when nothing is known (ALU-02). */
export function yearsActive({
  joiningDate,
  alumniSince,
}: {
  joiningDate: string | null;
  alumniSince: string | null;
}): string | null {
  const from = joiningDate?.slice(0, 4);
  const to = alumniSince?.slice(0, 4);
  if (from && to) return from === to ? from : `${from} to ${to}`;
  if (from) return `Since ${from}`;
  return to ? `Until ${to}` : null;
}
