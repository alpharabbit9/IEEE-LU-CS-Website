import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { UnauthenticatedException } from '../common/errors/app-exceptions.js';
import type { Principal } from './principal.js';

/**
 * Builds the principal from PostgreSQL: `sub` → `members.user_id` → `user_roles` →
 * `role_permissions` → `admin_scopes` (Architecture.md §24–25, plan.md Phase 03). Nothing here reads
 * the token. Not cached: role and scope changes must take effect on the next request (ADR 0005 §9).
 */
@Injectable()
export class PrincipalService {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(userId: string): Promise<Principal> {
    // All three are keyed by the auth user id and independent, so they go out together.
    const [member, userRoles, adminScopes] = await Promise.all([
      this.prisma.member.findFirst({
        where: { userId, deletedAt: null },
        select: {
          id: true,
          slug: true,
          fullName: true,
          preferredName: true,
          photoUrl: true,
          membershipStatus: { select: { code: true } },
        },
      }),
      this.prisma.userRole.findMany({
        where: { userId },
        select: {
          role: {
            select: {
              code: true,
              rolePermissions: {
                select: { permission: { select: { code: true } } },
              },
            },
          },
        },
      }),
      this.prisma.adminScope.findMany({
        where: { userId },
        select: { domain: { select: { code: true } } },
      }),
    ]);

    // A valid token with no live member row is not an application identity, so this is 401 rather
    // than 403 — and soft-deleting a member therefore revokes access (ADR 0005 §8).
    if (!member) {
      throw new UnauthenticatedException(
        'No active chapter member is linked to this account.',
      );
    }

    const permissions = new Set<string>();
    for (const { role } of userRoles) {
      for (const { permission } of role.rolePermissions) {
        permissions.add(permission.code);
      }
    }

    return {
      userId,
      memberId: member.id,
      slug: member.slug,
      fullName: member.fullName,
      preferredName: member.preferredName,
      photoUrl: member.photoUrl,
      membershipStatus: member.membershipStatus.code,
      roles: userRoles.map(({ role }) => role.code).sort(),
      permissions: [...permissions].sort(),
      scopes: adminScopes.map(({ domain }) => domain.code).sort(),
    };
  }
}
