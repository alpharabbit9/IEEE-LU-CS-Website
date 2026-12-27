import { z } from 'zod';

const origin = (name: string, example: string) =>
  z
    .url({
      protocol: /^https?$/,
      message: `${name} must be an http(s) URL`,
    })
    .refine(
      (value) => {
        const url = new URL(value);
        return url.pathname === '/' && !url.search && !url.hash;
      },
      { message: `${name} must be an origin such as ${example} (no path)` },
    )
    .transform((value) => new URL(value).origin);

/**
 * Server-side environment, validated once. Document every variable in `.env.example`.
 *
 * The two Supabase values are browser-safe by Supabase's design (hence the NEXT_PUBLIC_ names the
 * plan uses), but this app reads them on the server only: there is no browser Supabase client, so
 * no session token is ever reachable from page JavaScript (RD-06, ADR 0006 §8).
 */
const DEFAULT_SITE_URL = 'http://localhost:3000';
const blank = (value: unknown) => (value === '' ? undefined : value);

const serverEnvSchema = z.object({
  // Where this copy runs. Only `production` may be found by search engines.
  APP_ENV: z.preprocess(
    blank,
    z.enum(['development', 'staging', 'production']).default('development'),
  ),
  // The website's own public origin: canonical addresses, the sitemap and share pictures use it.
  SITE_URL: z.preprocess(
    blank,
    origin('SITE_URL', 'https://example.org').default(DEFAULT_SITE_URL),
  ),
  // Origin of the NestJS API. The browser never calls it directly; it goes through the Next proxy.
  API_BASE_URL: origin('API_BASE_URL', 'http://localhost:4000'),
  NEXT_PUBLIC_SUPABASE_URL: origin(
    'NEXT_PUBLIC_SUPABASE_URL',
    'https://abcdefgh.supabase.co',
  ),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ message: 'NEXT_PUBLIC_SUPABASE_ANON_KEY must be set' })
    .min(1, { message: 'NEXT_PUBLIC_SUPABASE_ANON_KEY must be set' }),
  // The same value as in the backend, which requires it in production (ADR 0015 §3).
  PROXY_SHARED_SECRET: z.preprocess(
    blank,
    z
      .string()
      .min(32, {
        message: 'PROXY_SHARED_SECRET must have at least 32 characters',
      })
      .optional(),
  ),
});

/** A deployed copy that miscounts its visitors or points search engines home to a laptop. */
const deployedEnvSchema = serverEnvSchema.refine(
  ({ APP_ENV, SITE_URL, PROXY_SHARED_SECRET }) =>
    APP_ENV === 'development' ||
    (SITE_URL !== DEFAULT_SITE_URL && PROXY_SHARED_SECRET !== undefined),
  {
    path: ['APP_ENV'],
    message: 'staging and production need SITE_URL and PROXY_SHARED_SECRET',
  },
);

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const SERVER_ENV_NAMES = Object.keys(serverEnvSchema.shape);

/** May be left out in development; the backend insists on it in production. */
export const OPTIONAL_SERVER_ENV_NAMES = [
  'APP_ENV',
  'SITE_URL',
  'PROXY_SHARED_SECRET',
];

/** Throws with variable names and rules only, never values. */
export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = deployedEnvSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
