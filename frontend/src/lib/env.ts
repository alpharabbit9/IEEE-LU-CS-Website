import { z } from 'zod';

/**
 * Server-side environment, validated once. Only genuinely browser-safe values may ever use the
 * NEXT_PUBLIC_ prefix; nothing needs it yet. Document every variable in `.env.example`.
 */
const serverEnvSchema = z.object({
  // Origin of the NestJS API. The browser never calls it directly; it goes through the Next proxy.
  API_BASE_URL: z
    .url({
      protocol: /^https?$/,
      message: 'API_BASE_URL must be an http(s) URL',
    })
    .refine(
      (value) => {
        const url = new URL(value);
        return url.pathname === '/' && !url.search && !url.hash;
      },
      {
        message:
          'API_BASE_URL must be an origin such as http://localhost:4000 (no path)',
      },
    )
    .transform((value) => new URL(value).origin),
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
