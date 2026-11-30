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
const serverEnvSchema = z.object({
  // Origin of the NestJS API. The browser never calls it directly; it goes through the Next proxy.
  API_BASE_URL: origin('API_BASE_URL', 'http://localhost:4000'),
  NEXT_PUBLIC_SUPABASE_URL: origin(
    'NEXT_PUBLIC_SUPABASE_URL',
    'https://abcdefgh.supabase.co',
  ),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ message: 'NEXT_PUBLIC_SUPABASE_ANON_KEY must be set' })
    .min(1, { message: 'NEXT_PUBLIC_SUPABASE_ANON_KEY must be set' }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const SERVER_ENV_NAMES = Object.keys(serverEnvSchema.shape);

/** Throws with variable names and rules only, never values. */
export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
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
