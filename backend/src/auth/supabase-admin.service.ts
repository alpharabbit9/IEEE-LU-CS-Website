import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type AuthError,
  createClient,
  type SupabaseClient,
} from '@supabase/supabase-js';
import { EnvironmentVariables } from '../common/config/env.validation.js';
import {
  AuthProviderUnavailableException,
  EmailAlreadyRegisteredException,
  InviteNotSentException,
  InviteRateLimitedException,
  WeakPasswordException,
} from '../common/errors/app-exceptions.js';

/** Without a timeout a hung identity provider would hold the sign-up request open indefinitely. */
const ADMIN_REQUEST_TIMEOUT_MS = 10_000;

const UNAVAILABLE_MESSAGE =
  'Accounts cannot be created right now. Please try again shortly.';

const INVITE_UNAVAILABLE_MESSAGE =
  'Invitations cannot be sent right now. Please try again shortly.';

const ACCOUNT_EXISTS_CODES = new Set(['email_exists', 'user_already_exists']);

const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(ADMIN_REQUEST_TIMEOUT_MS);
  return fetch(input, {
    ...init,
    signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
};

/**
 * The Supabase Auth Admin API, with the service-role key (ADR 0006 §4). Backend only. Nothing here
 * logs the email or password; errors are logged by code and status alone.
 */
@Injectable()
export class SupabaseAdminService {
  private readonly logger = new Logger(SupabaseAdminService.name);
  private readonly client: SupabaseClient;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.client = createClient(
      config.get('SUPABASE_URL', { infer: true }),
      config.get('SUPABASE_SERVICE_ROLE_KEY', { infer: true }),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: { fetch: fetchWithTimeout },
      },
    );
  }

  /**
   * Creates an auth user that can sign in at once: `email_confirm` marks the address confirmed and
   * no confirmation email is sent (ADR 0006 §4 explains why).
   * @returns the new auth user id.
   */
  async createConfirmedUser(email: string, password: string): Promise<string> {
    const { data, error } = await this.client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw this.toSignUpException(error);
    return data.user.id;
  }

  /**
   * Creates an auth user and has Supabase email them an invitation (ADR 0008 §5, §7). The invitee
   * chooses a password on `/set-password`. When Supabase refuses, it has created nobody.
   * @param redirectTo where the invitation link lands, on this site.
   * @returns the new auth user id.
   */
  async inviteUser(email: string, redirectTo: string): Promise<string> {
    const { data, error } = await this.client.auth.admin.inviteUserByEmail(
      email,
      { redirectTo },
    );
    if (error) throw this.toInviteException(error);
    return data.user.id;
  }

  /** Compensation for a sign-up whose database step failed. Throws if the provider refuses. */
  async deleteUser(userId: string): Promise<void> {
    const { error } = await this.client.auth.admin.deleteUser(userId);
    if (error) {
      throw new Error(
        `Supabase refused to delete the auth user (status ${error.status ?? 'none'}, code ${error.code ?? 'none'}).`,
      );
    }
  }

  private toSignUpException(error: AuthError): Error {
    if (ACCOUNT_EXISTS_CODES.has(error.code ?? '')) {
      return new EmailAlreadyRegisteredException();
    }
    if (error.code === 'weak_password') return new WeakPasswordException();

    // Anything else is the provider's or the configuration's problem (unreachable, timeout,
    // rejected service key), never something the member can fix by changing the form.
    this.logFailure('createUser', error);
    return new AuthProviderUnavailableException(UNAVAILABLE_MESSAGE);
  }

  private toInviteException(error: AuthError): Error {
    switch (error.code) {
      case 'email_exists':
      case 'user_already_exists':
        return EmailAlreadyRegisteredException.forInvitation();
      // Supabase's built-in mailer only sends to the project's team until custom SMTP is set up.
      case 'email_address_not_authorized':
      case 'email_address_invalid':
        this.logFailure('inviteUserByEmail', error);
        return new InviteNotSentException();
      case 'over_email_send_rate_limit':
        this.logFailure('inviteUserByEmail', error);
        return new InviteRateLimitedException();
      default:
        this.logFailure('inviteUserByEmail', error);
        return new AuthProviderUnavailableException(INVITE_UNAVAILABLE_MESSAGE);
    }
  }

  private logFailure(call: string, error: AuthError): void {
    this.logger.error(
      `Supabase Admin API ${call} failed (status ${error.status ?? 'none'}, code ${error.code ?? 'none'}).`,
    );
  }
}
