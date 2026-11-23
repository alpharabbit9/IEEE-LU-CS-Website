import { exportJWK, generateKeyPair, type JWTPayload, SignJWT } from 'jose';

const KEY_ID = 'test-es256';
const ASYMMETRIC_ALG = 'ES256';
const SYMMETRIC_ALG = 'HS256';

export interface TokenFactory {
  /** Serve this from the fake Supabase JWKS endpoint. */
  jwks: { keys: unknown[] };
  /** Signed with the key published in `jwks` (the asymmetric path). */
  asymmetric(sub: string, claims?: JWTPayload): Promise<string>;
  /** Signed with the shared secret (the legacy HS256 path). */
  symmetric(sub: string, claims?: JWTPayload): Promise<string>;
  /** Well-formed and correctly signed, but already expired. */
  expired(sub: string): Promise<string>;
  /** Signed by a key the server has never published. */
  wrongKey(sub: string): Promise<string>;
  /** An unsigned `alg: none` token — the classic downgrade attempt. */
  unsigned(sub: string): string;
  /** Correctly signed, but for a different issuer. */
  foreignIssuer(sub: string): Promise<string>;
}

/**
 * Mints the tokens a real Supabase project would, plus the malformed ones an attacker would.
 * Phase 03 is explicitly tested without a real Supabase project (plan.md Phase 03, "Out of scope").
 */
export async function createTokenFactory(
  issuer: string,
  audience: string,
  sharedSecret: string,
): Promise<TokenFactory> {
  const [signing, foreign] = await Promise.all([
    generateKeyPair(ASYMMETRIC_ALG, { extractable: true }),
    generateKeyPair(ASYMMETRIC_ALG, { extractable: true }),
  ]);
  const publicJwk = await exportJWK(signing.publicKey);
  const secret = new TextEncoder().encode(sharedSecret);

  const claimsFor = (sub: string, extra: JWTPayload = {}): SignJWT =>
    new SignJWT(extra)
      .setSubject(sub)
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime('5m');

  return {
    jwks: { keys: [{ ...publicJwk, kid: KEY_ID, alg: ASYMMETRIC_ALG, use: 'sig' }] },

    asymmetric: (sub, claims) =>
      claimsFor(sub, claims)
        .setProtectedHeader({ alg: ASYMMETRIC_ALG, kid: KEY_ID })
        .sign(signing.privateKey),

    symmetric: (sub, claims) =>
      claimsFor(sub, claims)
        .setProtectedHeader({ alg: SYMMETRIC_ALG })
        .sign(secret),

    expired: (sub) =>
      new SignJWT({})
        .setSubject(sub)
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt(Math.floor(Date.now() / 1000) - 3600)
        .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
        .setProtectedHeader({ alg: ASYMMETRIC_ALG, kid: KEY_ID })
        .sign(signing.privateKey),

    wrongKey: (sub) =>
      claimsFor(sub)
        .setProtectedHeader({ alg: ASYMMETRIC_ALG, kid: KEY_ID })
        .sign(foreign.privateKey),

    unsigned: (sub) => {
      const encode = (value: object): string =>
        Buffer.from(JSON.stringify(value)).toString('base64url');
      const header = encode({ alg: 'none', typ: 'JWT' });
      const payload = encode({
        sub,
        iss: issuer,
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 300,
      });
      return `${header}.${payload}.`;
    },

    foreignIssuer: (sub) =>
      new SignJWT({})
        .setSubject(sub)
        .setIssuer('https://attacker.example')
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime('5m')
        .setProtectedHeader({ alg: ASYMMETRIC_ALG, kid: KEY_ID })
        .sign(signing.privateKey),
  };
}
