import { chapterToday, toDateText } from '../../common/dates.js';
import type { MemberCertificateDto } from '../../certificates/dto/member-certificate.dto.js';
import type { PublicAchievementDto } from '../../content/achievements/dto/achievement.dto.js';
import type { PublicParticipationDto } from '../../events/participations/participation.dto.js';
import type { PublicPositionDto } from '../../organization/positions/position-history.service.js';
import type { JourneyEntryDto } from '../dto/public-member.dto.js';

/**
 * MEM-07, DATA-03: one line through everything on record, earliest first. On one day a position
 * comes before an event, and an event before what was won there.
 */
export function composeJourney({
  positions,
  participations,
  achievements,
  certificates,
}: {
  positions: readonly PublicPositionDto[];
  participations: readonly PublicParticipationDto[];
  achievements: readonly PublicAchievementDto[];
  certificates: readonly MemberCertificateDto[];
}): JourneyEntryDto[] {
  const entries: JourneyEntryDto[] = [
    ...positions.map(({ title, team, session, startDate, endDate }) => ({
      kind: 'POSITION' as const,
      date: startDate,
      endDate,
      title,
      details: [...(team ? [team] : []), session],
      eventSlug: null,
    })),
    ...participations.map(({ slug, title, startAt, roles }) => ({
      kind: 'PARTICIPATION' as const,
      date: toDateText(chapterToday(new Date(startAt)))!,
      endDate: null,
      title,
      details: roles.map(({ name }) => name),
      eventSlug: slug,
    })),
    ...achievements.map((achievement) => ({
      kind: 'ACHIEVEMENT' as const,
      date: achievement.achievementDate,
      endDate: null,
      title: achievement.title,
      details: [achievement.rank, achievement.eventName].filter(
        (detail) => detail !== null,
      ),
      eventSlug: null,
    })),
    ...certificates.map(({ title, event, issueDate }) => ({
      kind: 'CERTIFICATE' as const,
      date: issueDate,
      endDate: null,
      title,
      details: event ? [event] : [],
      eventSlug: null,
    })),
  ];
  const rank = {
    POSITION: 0,
    PARTICIPATION: 1,
    ACHIEVEMENT: 2,
    CERTIFICATE: 3,
  };
  return entries.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      rank[a.kind] - rank[b.kind] ||
      a.title.localeCompare(b.title),
  );
}
