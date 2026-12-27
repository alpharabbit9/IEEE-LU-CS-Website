import 'reflect-metadata';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MinLength,
  Min,
  ValidateIf,
  validateSync,
} from 'class-validator';

export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export const APP_ENVIRONMENTS = [
  'development',
  'staging',
  'production',
] as const;
export const LOG_LEVELS = ['debug', 'info', 'warn', 'error', 'silent'] as const;

/** `.env.example` ships optional variables empty, which means "not set". */
const emptyToUnset = ({ value }: { value: unknown }) =>
  value === '' ? undefined : value;

/** Every environment variable the backend reads. Document new ones in `.env.example`. */
export class EnvironmentVariables {
  @IsIn(NODE_ENVIRONMENTS)
  NODE_ENV!: (typeof NODE_ENVIRONMENTS)[number];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @Matches(/^https?:\/\/[^/\s]+$/, {
    message:
      'FRONTEND_ORIGIN must be an origin such as http://localhost:3000 (scheme and host, no path)',
  })
  FRONTEND_ORIGIN!: string;

  @Matches(/^postgres(ql)?:\/\/\S+$/, {
    message: 'DATABASE_URL must be a postgresql:// connection string',
  })
  DATABASE_URL!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_TTL_MS!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT!: number;

  /** Which copy of the system this is. Staging also runs with NODE_ENV=production. */
  @IsIn(APP_ENVIRONMENTS)
  APP_ENV!: (typeof APP_ENVIRONMENTS)[number];

  /** What is running, usually the commit; in every log line and error report. */
  @Transform(emptyToUnset)
  @IsOptional()
  @Matches(/^[\w.-]{1,64}$/)
  APP_VERSION?: string;

  /** Sentry project address. Without it, errors are only logged. */
  @Transform(emptyToUnset)
  @IsOptional()
  @Matches(/^https?:\/\/\w+@[^/\s]+\/\d+$/, {
    message: 'SENTRY_DSN must be the DSN of a Sentry project',
  })
  SENTRY_DSN?: string;

  @IsIn(LOG_LEVELS)
  LOG_LEVEL!: (typeof LOG_LEVELS)[number];

  /**
   * The Supabase project origin. Required: it locates the published public keys used to verify
   * access tokens (ES256/RS256 only) and provides the default issuer, so a backend without it could
   * not authenticate anyone (ADR 0005 §1).
   */
  @Matches(/^https?:\/\/[^/\s]+$/, {
    message:
      'SUPABASE_URL must be an origin such as https://abcdefgh.supabase.co (scheme and host, no path)',
  })
  SUPABASE_URL!: string;

  /**
   * Defaults to `<SUPABASE_URL>/auth/v1`; override only for a self-hosted project. An empty value,
   * as `.env.example` ships it, means "not set" rather than an invalid issuer.
   */
  @Transform(emptyToUnset)
  @IsOptional()
  @IsString()
  @MinLength(1)
  SUPABASE_JWT_ISSUER?: string;

  @IsString()
  @MinLength(1)
  SUPABASE_JWT_AUDIENCE!: string;

  /**
   * Supabase service-role (secret) key. Required: member sign-up creates the auth user through the
   * Admin API (ADR 0006 §4). Backend only; it must never reach the browser.
   */
  @IsString()
  @MinLength(1)
  SUPABASE_SERVICE_ROLE_KEY!: string;

  /**
   * Shared with the Next.js server, which proves with it that the visitor address it reports is
   * genuine (ADR 0015 §3). Required in production: without it all visitors share one rate limit.
   */
  @Transform(emptyToUnset)
  @ValidateIf(
    (env: EnvironmentVariables) =>
      env.NODE_ENV === 'production' || env.PROXY_SHARED_SECRET !== undefined,
  )
  @IsString()
  @MinLength(32)
  PROXY_SHARED_SECRET?: string;

  /** Resend API key. Without it, outside production, emails are written to EMAIL_SINK_DIR. */
  @Transform(emptyToUnset)
  @IsOptional()
  @IsString()
  RESEND_API_KEY?: string;

  /** Sender of every email, on a domain verified in Resend. Required once a key is set. */
  @Transform(emptyToUnset)
  @ValidateIf(
    (env: EnvironmentVariables) =>
      env.RESEND_API_KEY !== undefined || env.EMAIL_FROM !== undefined,
  )
  @Matches(/^[^<>\r\n]*<?[^\s<>@]+@[^\s<>@]+>?$/, {
    message: 'EMAIL_FROM must be an address, or a name and <address>',
  })
  EMAIL_FROM?: string;

  @IsString()
  @MinLength(1)
  EMAIL_SINK_DIR!: string;
}

const DEFAULTS = {
  NODE_ENV: 'development',
  APP_ENV: 'development',
  PORT: '4000',
  THROTTLE_TTL_MS: '60000',
  THROTTLE_LIMIT: '100',
  LOG_LEVEL: 'info',
  SUPABASE_JWT_AUDIENCE: 'authenticated',
  EMAIL_SINK_DIR: '.email-sink',
};

/**
 * Validates the raw environment and returns typed values. Throws with variable names and rules
 * only, never the values, because they may be secrets.
 */
export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, {
    ...DEFAULTS,
    ...config,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    const lines = errors.map(
      (error) =>
        `  - ${error.property}: ${Object.values(error.constraints ?? {}).join('; ')}`,
    );
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  assertSafeDeployment(validated);
  return validated;
}

/** What would only be noticed once it is too late (Architecture.md §88). */
function assertSafeDeployment(env: EnvironmentVariables): void {
  const problems: string[] = [];
  if (env.APP_ENV !== 'development' && env.NODE_ENV !== 'production') {
    problems.push(
      'APP_ENV: staging and production must run with NODE_ENV=production',
    );
  }
  if (
    env.APP_ENV === 'production' &&
    !env.FRONTEND_ORIGIN.startsWith('https://')
  ) {
    // It is also printed on every certificate, where it can never be corrected.
    problems.push('FRONTEND_ORIGIN: must start with https:// in production');
  }
  if (problems.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n${problems.map((one) => `  - ${one}`).join('\n')}`,
    );
  }
}
