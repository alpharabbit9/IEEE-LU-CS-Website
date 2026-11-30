import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { assertScopesFitRole } from '../../access-control/admin-role-rules.js';
import { AdminScopeService } from '../../access-control/admin-scope.service.js';
import { RoleAssignmentService } from '../../access-control/role-assignment.service.js';
import { RoleCode } from '../../access-control/role-codes.js';
import { EnvironmentVariables } from '../../common/config/env.validation.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import { EmailAlreadyRegisteredException } from '../../common/errors/app-exceptions.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AccountDirectoryService } from '../../members/account-directory.service.js';
import { MembersService } from '../../members/members.service.js';
import { SupabaseAdminService } from '../supabase-admin.service.js';

/** Invited people are current chapter members; status never grants access (ADR 0008 §5). */
const INVITED_MEMBERSHIP_STATUS = 'ACTIVE';

export interface ProvisionAccountInput {
  fullName: string;
  email: string;
  /** The role on top of MEMBER; MEMBER alone is allowed (application approval, Phase 14). */
  roleCode: RoleCode;
  /** `content_domains.code` values; required for, and only for, DEPARTMENT_ADMIN. */
  scopes: readonly string[];
  /** The auth user id of the administrator who sends the invitation. */
  invitedBy: string;
}

export interface ProvisionedAccount {
  memberId: string;
  userId: string;
}

/**
 * The one way an invited account is made (plan.md Phase 06, ADR 0008 §5): Supabase invite first,
 * because its user id is what links the member; then one database transaction; and if that fails,
 * the invited auth user is deleted again so no account exists without a member behind it.
 */
@Injectable()
export class AccountProvisioningService {
  private readonly logger = new Logger(AccountProvisioningService.name);
  private readonly invitationRedirect: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly members: MembersService,
    private readonly directory: AccountDirectoryService,
    private readonly roles: RoleAssignmentService,
    private readonly scopes: AdminScopeService,
    private readonly supabaseAdmin: SupabaseAdminService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    const origin = config.get('FRONTEND_ORIGIN', { infer: true });
    this.invitationRedirect = `${origin}/auth/callback?next=/set-password`;
  }

  async provisionAccount(
    input: ProvisionAccountInput,
  ): Promise<ProvisionedAccount> {
    // Everything that can be refused is refused before Supabase sends an email.
    assertScopesFitRole(input.roleCode, input.scopes);
    await this.scopes.assertKnownDomains(input.scopes);
    if (await this.directory.isEmailInUse(input.email)) {
      throw EmailAlreadyRegisteredException.forInvitation();
    }

    const userId = await this.supabaseAdmin.inviteUser(
      input.email,
      this.invitationRedirect,
    );
    try {
      const memberId = await this.prisma.$transaction(
        (tx) => this.recordAccount(tx, userId, input),
        { timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS },
      );
      return { memberId, userId };
    } catch (error) {
      await this.removeInvitedAuthUser(userId);
      throw isEmailUniqueViolation(error)
        ? EmailAlreadyRegisteredException.forInvitation()
        : error;
    }
  }

  private async recordAccount(
    tx: Prisma.TransactionClient,
    userId: string,
    input: ProvisionAccountInput,
  ): Promise<string> {
    const actor = { userId: input.invitedBy };
    const member = await this.members.createMember(
      {
        fullName: input.fullName,
        membershipStatusCode: INVITED_MEMBERSHIP_STATUS,
        userId,
        email: input.email,
        actor,
        via: 'admin-invite',
        statusReason: 'Invited by an administrator.',
      },
      tx,
    );
    await this.roles.assign(tx, {
      userId,
      roleCode: RoleCode.MEMBER,
      assignedBy: input.invitedBy,
      actor,
    });
    if (input.roleCode !== RoleCode.MEMBER) {
      await this.roles.assign(tx, {
        userId,
        roleCode: input.roleCode,
        assignedBy: input.invitedBy,
        actor,
      });
    }
    if (input.scopes.length > 0) {
      await this.scopes.replace(tx, {
        userId,
        domainCodes: input.scopes,
        actor,
      });
    }
    return member.id;
  }

  private async removeInvitedAuthUser(userId: string): Promise<void> {
    try {
      await this.supabaseAdmin.deleteUser(userId);
    } catch (error) {
      // The invitation email is out, but its link leads to an account the API answers 401 for,
      // because no member is linked. Someone must delete it by hand.
      this.logger.error(
        `Invitation failed and auth user ${userId} could not be removed; delete it in the Supabase dashboard. ${error instanceof Error ? error.message : ''}`,
      );
    }
  }
}

/** A concurrent invitation or sign-up claimed the email between the check and the insert. */
function isEmailUniqueViolation(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== 'P2002'
  ) {
    return false;
  }
  // Under @prisma/adapter-pg the constraint arrives in `meta.driverAdapterError` (members.service.ts).
  const meta: Record<string, unknown> = error.meta ?? {};
  const adapterError = meta.driverAdapterError as
    { cause?: { constraint?: unknown } } | undefined;
  return JSON.stringify([
    meta.target,
    adapterError?.cause?.constraint,
  ]).includes('email');
}
