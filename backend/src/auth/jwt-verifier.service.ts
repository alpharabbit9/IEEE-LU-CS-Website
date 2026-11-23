import { Injectable, Logger } from '@nestjs/common';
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
import {
  AuthProviderUnavailableException,
  UnauthenticatedException,
} from '../common/errors/app-exceptions.js';

/**
 * The only accepted algorithms: Supabase's asymmetric signing keys, checked against the public keys
 * the project publishes. The legacy shared-secret scheme (HS256) is deliberately unsupported, so the
 * backend holds no signing secret and there is no HMAC path a public key could be confused with
 * (ADR 0005 §1). `jwtVerify` enforces this list before it resolves any key.
 */
const ACCEPTED_ALGORITHMS = ['ES256', 'RS256'] as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The project's public keys could not be loaded: the provider's problem, not the token's. */
class KeySetUnavailableError extends Error {}

/** Verifies a Supabase access token and returns nothing but the auth user id it proves. */
@Injectable()
export class JwtVerifierService {
  private readonly logger = new Logger(JwtVerifierService.name);
  private readonly getKey: JWTVerifyGetKey;
  private readonly verifyOptions: JWTVerifyOptions;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const origin = config
      .get('SUPABASE_URL', { infer: true })
      .replace(/\/+$/, '');
    const remoteKeySet = createRemoteJWKSet(
      new URL(`${origin}/auth/v1/.well-known/jwks.json`),
    );

    // `jose` fetches the key set inside the same call that picks a key. Only "no key matches this
    // token's kid" says anything about the token; a timeout, refused connection, non-200 response
    // or malformed key set is an outage, and must not tell the caller their token is invalid
    // (ADR 0005 §11).
    this.getKey = async (header, token) => {
      try {
        return await remoteKeySet(header, token);
      } catch (error) {
        if (
          error instanceof joseErrors.JWKSNoMatchingKey ||
          error instanceof joseErrors.JWKSMultipleMatchingKeys
        ) {
          throw error;
        }
        throw new KeySetUnavailableError(
          error instanceof Error ? error.message : String(error),
        );
      }
    };

    this.verifyOptions = {
      issuer:
        config.get('SUPABASE_JWT_ISSUER', { infer: true }) ??
        `${origin}/auth/v1`,
      audience: config.get('SUPABASE_JWT_AUDIENCE', { infer: true }),
      algorithms: [...ACCEPTED_ALGORITHMS],
    };
  }

  /**
   * @returns the Supabase auth user id (`sub`).
   * @throws 401 for every token problem; 503 when the signing keys cannot be loaded.
   */
  async verify(token: string): Promise<string> {
    this.assertAcceptedAlgorithm(token);

    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.getKey, this.verifyOptions));
    } catch (error) {
      if (error instanceof KeySetUnavailableError) {
        this.logger.error(
          `Could not load the Supabase signing keys: ${error.message}`,
        );
        throw new AuthProviderUnavailableException();
      }
      // Expiry is worth distinguishing so the frontend knows to refresh rather than sign out.
      // Every other reason collapses to one message so nothing about the keys or claims leaks.
      throw new UnauthenticatedException(
        error instanceof joseErrors.JWTExpired
          ? 'Authentication token has expired.'
          : 'Invalid authentication token.',
      );
    }

    const sub = payload.sub;
    if (typeof sub !== 'string' || !UUID_PATTERN.test(sub)) {
      throw new UnauthenticatedException(
        'Authentication token has no usable subject.',
      );
    }
    return sub;
  }

  /** Rejects malformed tokens and foreign algorithms (including `alg: none`) with a clear reason. */
  private assertAcceptedAlgorithm(token: string): void {
    let algorithm: string | undefined;
    try {
      algorithm = decodeProtectedHeader(token).alg;
    } catch {
      throw new UnauthenticatedException('Malformed authentication token.');
    }

    if (
      algorithm === undefined ||
      !(ACCEPTED_ALGORITHMS as readonly string[]).includes(algorithm)
    ) {
      throw new UnauthenticatedException(
        'Authentication token uses an unsupported signing algorithm.',
      );
    }
  }
}
