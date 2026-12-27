import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { PUBLIC_PROFILE_STATUSES, readPrivacy } from './privacy.js';

/** What any page may show about a member it mentions. */
export interface PublicMemberRef {
  slug: string;
  fullName: string;
  photoUrl: string | null;
}

/** The author of something published. Without a public profile only the name is left. */
export interface Byline {
  slug: string | null;
  fullName: string;
  photoUrl: string | null;
}

export interface MemberOption {
  id: string;
  fullName: string;
  department: string | null;
  batch: string | null;
  photoUrl: string | null;
}

/** Public references to members, for modules that link to them (events, committees). */
@Injectable()
export class MemberCardsService {
  constructor(private readonly prisma: PrismaService) {}

  /** For the impact numbers: membership now, not everyone there ever was (NC-12). */
  countActive(): Promise<number> {
    return this.prisma.member.count({
      where: { membershipStatus: { code: 'ACTIVE' }, deletedAt: null },
    });
  }

  /** Keyed by member id. Members without a public profile are absent. */
  async publicRefs(
    memberIds: readonly (string | null)[],
  ): Promise<Map<string, PublicMemberRef>> {
    const ids = [...new Set(memberIds.filter((id) => id !== null))];
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.member.findMany({
      where: {
        id: { in: ids },
        deletedAt: null,
        membershipStatus: { code: { in: [...PUBLIC_PROFILE_STATUSES] } },
      },
      select: { id: true, slug: true, fullName: true, photoUrl: true },
    });
    return new Map(rows.map(({ id, ...ref }) => [id, ref]));
  }

  /**
   * Authors by member id. Published work outlives a membership (it is the chapter's archive), so an
   * author whose profile is closed is still named, without link or photo (ADR 0032 §5).
   */
  async bylines(memberIds: readonly string[]): Promise<Map<string, Byline>> {
    const [names, refs] = await Promise.all([
      this.prisma.member.findMany({
        where: { id: { in: [...new Set(memberIds)] } },
        select: { id: true, fullName: true },
      }),
      this.publicRefs(memberIds),
    ]);
    return new Map(
      names.map(({ id, fullName }) => [
        id,
        refs.get(id) ?? { slug: null, fullName, photoUrl: null },
      ]),
    );
  }

  /** The member behind a public profile address; null when there is none. */
  async idBySlug(slug: string): Promise<string | null> {
    const row = await this.prisma.member.findFirst({
      where: {
        slug,
        deletedAt: null,
        membershipStatus: { code: { in: [...PUBLIC_PROFILE_STATUSES] } },
      },
      select: { id: true },
    });
    return row?.id ?? null;
  }

  /** For pickers any member can use: only who has a public profile, and only what it says. */
  async publicOptions(search: string): Promise<MemberOption[]> {
    const text = search.trim();
    if (!text) return [];
    const rows = await this.prisma.member.findMany({
      where: {
        deletedAt: null,
        membershipStatus: { code: { in: [...PUBLIC_PROFILE_STATUSES] } },
        fullName: { contains: text, mode: 'insensitive' },
      },
      select: {
        id: true,
        fullName: true,
        department: true,
        batch: true,
        photoUrl: true,
        privacySettings: true,
      },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      take: 10,
    });
    return rows.map(({ privacySettings, batch, ...row }) => ({
      ...row,
      batch: readPrivacy(privacySettings).batch ? batch : null,
    }));
  }

  /**
   * For pickers used by admins who may not read member records: name, batch and photo, nothing
   * private. Without a search text it answers with nobody rather than with the whole roster.
   */
  async options(search: string): Promise<MemberOption[]> {
    const text = search.trim();
    if (!text) return [];
    return this.prisma.member.findMany({
      where: {
        deletedAt: null,
        fullName: { contains: text, mode: 'insensitive' },
      },
      select: {
        id: true,
        fullName: true,
        department: true,
        batch: true,
        photoUrl: true,
      },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      take: 10,
    });
  }
}
