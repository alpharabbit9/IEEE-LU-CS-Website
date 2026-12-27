import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { toDateText } from '../../common/dates.js';
import type {
  SelfMemberDto,
  UpdateMyProfileDto,
} from '../dto/self-member.dto.js';
import { LINKS_SELECT, replaceLinks } from '../member-links.js';
import { memberNotFound } from '../members.errors.js';
import { mergePrivacy, type PrivacySettings, readPrivacy } from '../privacy.js';

/** A member's own profile (MEM-19, MEM-20). The member id always comes from the signed-in principal. */
@Injectable()
export class MyProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(memberId: string): Promise<SelfMemberDto> {
    const row = await this.prisma.member.findFirst({
      where: { id: memberId, deletedAt: null },
      include: {
        membershipStatus: { select: { code: true } },
        links: LINKS_SELECT,
      },
    });
    if (!row) throw memberNotFound();
    return {
      slug: row.slug,
      fullName: row.fullName,
      preferredName: row.preferredName,
      photoUrl: row.photoUrl,
      bio: row.bio,
      links: row.links,
      privacy: readPrivacy(row.privacySettings),
      email: row.email,
      phone: row.phone,
      studentId: row.studentId,
      ieeeId: row.ieeeId,
      university: row.university,
      department: row.department,
      batch: row.batch,
      membershipStatus: row.membershipStatus.code,
      joiningDate: toDateText(row.joiningDate),
      alumniSince: toDateText(row.alumniSince),
      ieeeMembershipStatus: row.ieeeMembershipStatus,
      ieeeCsMembershipStatus: row.ieeeCsMembershipStatus,
      hasPublicProfile: ['ACTIVE', 'ALUMNI'].includes(
        row.membershipStatus.code,
      ),
    };
  }

  /** Not audited: these are the member's own words and choices, not an administrative change. */
  async update(
    memberId: string,
    dto: UpdateMyProfileDto,
  ): Promise<SelfMemberDto> {
    await this.prisma.$transaction(async (tx) => {
      // Two tabs saving different switches must not undo each other.
      await tx.$queryRaw`SELECT id FROM members WHERE id = ${memberId}::uuid FOR UPDATE`;
      const { privacySettings } = await tx.member.findUniqueOrThrow({
        where: { id: memberId },
        select: { privacySettings: true },
      });
      await tx.member.update({
        where: { id: memberId },
        data: {
          preferredName: dto.preferredName,
          bio: dto.bio,
          ...(dto.privacy && {
            privacySettings: mergePrivacy(
              privacySettings,
              definedOnly(dto.privacy),
            ),
          }),
        },
      });
      if (dto.links) await replaceLinks(tx, memberId, dto.links);
    });
    return this.get(memberId);
  }
}

/** class-transformer leaves unsent switches as undefined, which would overwrite the stored ones. */
function definedOnly(changes: Partial<PrivacySettings>) {
  return Object.fromEntries(
    Object.entries(changes).filter(([, value]) => typeof value === 'boolean'),
  );
}
