import 'reflect-metadata';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MinLength,
  Min,
  validateSync,
} from 'class-validator';

export const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
export const LOG_LEVELS = ['debug', 'info', 'warn', 'error', 'silent'] as const;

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

  @IsIn(LOG_LEVELS)
  LOG_LEVEL!: (typeof LOG_LEVELS)[number];

  /**
   * The Supabase project origin. Required: it locates the JWKS endpoint used to verify
   * asymmetrically signed access tokens and provides the default issuer, so a backend without it
   * could not authenticate anyone (ADR 0005 §1).
   */
  @Matches(/^https?:\/\/[^/\s]+$/, {
    message:
      'SUPABASE_URL must be an origin such as https://abcdefgh.supabase.co (scheme and host, no path)',
  })
  SUPABASE_URL!: string;

  /**
   * Only needed while the project still signs tokens with the legacy shared secret (HS256). When
   * it is absent, HS256 tokens are rejected and only ES256/RS256 are accepted.
   */
  @IsOptional()
  @IsString()
  @MinLength(1)
  SUPABASE_JWT_SECRET?: string;

  /** Defaults to `<SUPABASE_URL>/auth/v1`; override only for a self-hosted project. */
  @IsOptional()
  @IsString()
  @MinLength(1)
  SUPABASE_JWT_ISSUER?: string;

  @IsString()
  @MinLength(1)
  SUPABASE_JWT_AUDIENCE!: string;
}

const DEFAULTS = {
  NODE_ENV: 'development',
  PORT: '4000',
  THROTTLE_TTL_MS: '60000',
  THROTTLE_LIMIT: '100',
  LOG_LEVEL: 'info',
  SUPABASE_JWT_AUDIENCE: 'authenticated',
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
  return validated;
}
