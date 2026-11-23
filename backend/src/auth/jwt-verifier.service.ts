import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createRemoteJWKSet,
  decodeProtectedHeader,
  errors as joseErrors,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
  type JWTVerifyOptions,
} from 'jose';
import { EnvironmentVariables } from '../common/config/env.validation.js';
import { UnauthenticatedException } from '../common/errors/app-exceptions.js';

/**
 * Algorithms verified against the project's published public keys. The token's `alg` selects the
 * path, which is only safe because each path passes its own single-purpose allow-list to
 * `jwtVerify`: the two never share key material, so a public key can never be used as an HMAC
 * secret (ADR 0005 §1).
 */
const ASYMMETRIC_ALGORITHMS = ['ES256', 'RS256'] as const;

/** The legacy Supabase shared-secret algorithm. Usable only when SUPABASE_JWT_SECRET is set. */
const SYMMETRIC_ALGORITHMS = ['HS256'] as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Verifies a Supabase access token and returns nothing but the auth user id it proves. */
@Injectable()
export class JwtVerifierService {
  private readonly jwks: JWTVerifyGetKey;
  private readonly secret?: Uint8Array;
  private readonly verifyOptions: JWTVerifyOptions;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const origin = config
      .get('SUPABASE_URL', { infer: true })
      .replace(/\/+$/, '');
    const secret = config.get('SUPABASE_JWT_SECRET', { infer: true });

    this.jwks = createRemoteJWKSet(
      new URL(`${origin}/auth/v1/.well-known/jwks.json`),
    );
    this.secret = secret ? new TextEncoder().encode(secret) : undefined;
    this.verifyOptions = {
      issuer:
        config.get('SUPABASE_JWT_ISSUER', { infer: true }) ??
        `${origin}/auth/v1`,
      audience: config.get('SUPABASE_JWT_AUDIENCE', { infer: true }),
    };
  }

  /** @returns the Supabase auth user id (`sub`). Throws 401 for every other outcome. */
  async verify(token: string): Promise<string> {
    const algorithm = this.readAlgorithm(token);
    const symmetric = (SYMMETRIC_ALGORITHMS as readonly string[]).includes(
      algorithm,
    );

    if (symmetric && this.secret === undefined) {
      // Configuration gap, not a forged token: refuse rather than fall through to the other path.
      throw new UnauthenticatedException(
        'This token is signed with a shared secret, which this server is not configured to verify.',
      );
    }

    const payload = await this.verifySignature(
      token,
      symmetric ? this.secret : undefined,
    );
    const sub = payload.sub;
    if (typeof sub !== 'string' || !UUID_PATTERN.test(sub)) {
      throw new UnauthenticatedException(
        'Authentication token has no usable subject.',
      );
    }
    return sub;
  }

  /** `secret` present means the symmetric path; absent means verify against the project's JWKS. */
  private async verifySignature(
    token: string,
    secret: Uint8Array | undefined,
  ): Promise<JWTPayload> {
    try {
      const { payload } = secret
        ? await jwtVerify(token, secret, {
            ...this.verifyOptions,
            algorithms: [...SYMMETRIC_ALGORITHMS],
          })
        : await jwtVerify(token, this.jwks, {
            ...this.verifyOptions,
            algorithms: [...ASYMMETRIC_ALGORITHMS],
          });
      return payload;
    } catch (error) {
      // Expiry is worth distinguishing so the frontend knows to refresh rather than sign out.
      // Every other reason collapses to one message so nothing about the keys or claims leaks.
      throw new UnauthenticatedException(
        error instanceof joseErrors.JWTExpired
          ? 'Authentication token has expired.'
          : 'Invalid authentication token.',
      );
    }
  }

  private readAlgorithm(token: string): string {
    let algorithm: string | undefined;
    try {
      algorithm = decodeProtectedHeader(token).alg;
    } catch {
      throw new UnauthenticatedException('Malformed authentication token.');
    }

    const accepted: readonly string[] = [
      ...ASYMMETRIC_ALGORITHMS,
      ...SYMMETRIC_ALGORITHMS,
    ];
    // Also what rejects `alg: none`: it is simply not on the list.
    if (algorithm === undefined || !accepted.includes(algorithm)) {
      throw new UnauthenticatedException(
        'Authentication token uses an unsupported signing algorithm.',
      );
    }
    return algorithm;
  }
}
