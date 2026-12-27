import type { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { EnvironmentVariables } from '../config/env.validation.js';

/**
 * A Supabase client holding the service-role key. Backend only. Every call has a time limit:
 * without one, a hung Supabase would hold our own request open indefinitely.
 */
export function createServiceClient(
  config: ConfigService<EnvironmentVariables, true>,
  timeoutMs: number,
): SupabaseClient {
  const fetchWithTimeout: typeof fetch = (input, init) => {
    const timeout = AbortSignal.timeout(timeoutMs);
    return fetch(input, {
      ...init,
      signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
    });
  };
  return createClient(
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
