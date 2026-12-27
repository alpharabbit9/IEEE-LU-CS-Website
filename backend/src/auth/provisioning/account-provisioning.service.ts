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
import {
  type ApplicantDetails,
  ApplicantMembersService,
} from '../../members/applicant-members.service.js';
import { MembersService } from '../../members/members.service.js';
import { normalizeIeeeId } from '../../members/roster-identity.js';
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
  /** Present when an application is approved: a matching roster member is completed instead. */
  applicant?: ApplicantDetails;
}

/** More database work that must succeed or fail together with the account. */
type AlongWithAccount = (
  tx: Prisma.TransactionClient,
  account: ProvisionedAccount,
) => Promise<void>;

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
    private readonly applicants: ApplicantMembersService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    const origin = config.get('FRONTEND_ORIGIN', { infer: true });
    this.invitationRedirect = `${origin}/auth/callback?next=/set-password`;
  }

  async provisionAccount(
    input: ProvisionAccountInput,
    alongWithAccount?: AlongWithAccount,
  ): Promise<ProvisionedAccount> {
    // Everything that can be refused is refused before Supabase sends an email.
    assertScopesFitRole(input.roleCode, input.scopes);
    await this.scopes.assertKnownDomains(input.scopes);
    const existingId = input.applicant
      ? await this.applicants.findExisting({ ...input, ...input.applicant })
      : null;
    if (!existingId && (await this.directory.isEmailInUse(input.email))) {
      throw EmailAlreadyRegisteredException.forInvitation();
    }

    const userId = await this.supabaseAdmin.inviteUser(
      input.email,
      this.invitationRedirect,
    );
    try {
      const memberId = await this.prisma.$transaction(
        async (tx) => {
          const id = await this.recordAccount(tx, userId, input, existingId);
          await alongWithAccount?.(tx, { memberId: id, userId });
          return id;
        },
        { timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS },
      );
      return { memberId, userId };
    } catch (error) {
      await this.removeInvitedAuthUser(userId);
      throw isAccountUniqueViolation(error)
        ? EmailAlreadyRegisteredException.forInvitation()
        : error;
    }
  }

  private async recordAccount(
    tx: Prisma.TransactionClient,
    userId: string,
    input: ProvisionAccountInput,
    existingId: string | null,
  ): Promise<string> {
    const actor = { userId: input.invitedBy };
    const memberId = existingId ?? (await this.createMember(tx, userId, input));
    if (existingId && input.applicant) {
      await this.applicants.link(
        tx,
        existingId,
        userId,
        { ...input, ...input.applicant },
        input.invitedBy,
      );
    }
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
    return memberId;
  }

  private async createMember(
    tx: Prisma.TransactionClient,
    userId: string,
    { applicant, ...input }: ProvisionAccountInput,
  ): Promise<string> {
    const member = await this.members.createMember(
      {
        ...applicant,
        ieeeId: applicant?.ieeeId ? normalizeIeeeId(applicant.ieeeId) : null,
        fullName: input.fullName,
        membershipStatusCode: INVITED_MEMBERSHIP_STATUS,
        userId,
        email: input.email,
        actor: { userId: input.invitedBy },
        via: applicant ? 'application' : 'admin-invite',
        statusReason: applicant
          ? 'Application approved.'
          : 'Invited by an administrator.',
      },
      tx,
    );
    return member.id;
  }

  private async removeInvitedAuthUser(userId: string): Promise<void> {
    try {
      // Inviting an address twice yields the same auth user. When two administrators act at the
      // same moment, the one who came second must not delete the account of the one who won.
      if (await this.directory.isAccountLinked(userId)) return;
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

/**
 * A concurrent invitation or sign-up claimed the email between the check and the insert. When both
 * invited the same address they also share one auth user, and then `user_id` may be reported first.
 */
function isAccountUniqueViolation(error: unknown): boolean {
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
  const described = JSON.stringify([
    meta.target,
    adapterError?.cause?.constraint,
  ]);
  return described.includes('email') || described.includes('user_id');
}
