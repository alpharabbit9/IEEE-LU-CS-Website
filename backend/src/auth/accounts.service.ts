import { Injectable, Logger } from '@nestjs/common';
import { RoleAssignmentService } from '../access-control/role-assignment.service.js';
import { RoleCode } from '../access-control/role-codes.js';
import { PrismaService } from '../common/database/prisma.service.js';
import {
  AccountAlreadyExistsException,
  InvalidIeeeIdException,
} from '../common/errors/app-exceptions.js';
import { MemberAccountsService } from '../members/member-accounts.service.js';
import type { AccountCreatedDto } from './dto/account-created.dto.js';
import type { CreateAccountDto } from './dto/create-account.dto.js';
import { SupabaseAdminService } from './supabase-admin.service.js';

/**
 * Roster-gated self sign-up (ADR 0006 §1–4): only someone whose IEEE ID and name match a live
 * roster member gets an account, and that account is linked to that member row.
 */
@Injectable()
export class AccountsService {
  private readonly logger = new Logger(AccountsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly memberAccounts: MemberAccountsService,
    private readonly roleAssignments: RoleAssignmentService,
    private readonly supabaseAdmin: SupabaseAdminService,
  ) {}

  async createAccount(dto: CreateAccountDto): Promise<AccountCreatedDto> {
    const match = await this.memberAccounts.findRosterMatch(
      dto.ieeeId,
      dto.fullName,
    );
    if (!match) throw new InvalidIeeeIdException();
    if (match.hasAccount) throw new AccountAlreadyExistsException();
    await this.memberAccounts.assertContactDetailsAvailable(
      match.memberId,
      dto,
    );

    // The auth user has to exist first: its id is what links the member. If the database step then
    // fails, the auth user is removed again so no account exists without a member behind it.
    const userId = await this.supabaseAdmin.createConfirmedUser(
      dto.email,
      dto.password,
    );
    try {
      await this.prisma.$transaction(async (tx) => {
        await this.memberAccounts.linkAccount(tx, {
          memberId: match.memberId,
          userId,
          email: dto.email,
          studentId: dto.studentId,
          department: dto.department,
          batch: dto.batch,
          section: dto.section,
        });
        await this.roleAssignments.assign(tx, {
          userId,
          roleCode: RoleCode.MEMBER,
          assignedBy: null,
          actor: { userId },
        });
      });
    } catch (error) {
      await this.removeOrphanedAuthUser(userId);
      throw error;
    }

    return { slug: match.slug };
  }

  private async removeOrphanedAuthUser(userId: string): Promise<void> {
    try {
      await this.supabaseAdmin.deleteUser(userId);
    } catch (error) {
      // Not fatal for the response, but someone must clean up: the user can sign in to Supabase and
      // gets 401 from this API, because no member is linked.
      this.logger.error(
        `Sign-up failed and auth user ${userId} could not be removed; delete it in the Supabase dashboard. ${error instanceof Error ? error.message : ''}`,
      );
    }
  }
}
