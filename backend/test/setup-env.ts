// Runs before every test file. Secrets such as DATABASE_URL come from backend/.env.test (preferred)
// or backend/.env; only non-secret values are pinned here.
process.env.NODE_ENV = 'test';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:3000';
process.env.LOG_LEVEL ??= 'silent';

// Auth configuration so AppModule's environment validation passes in every suite. A throwaway test
// value, never a real Supabase project: the auth suites sign their own tokens and serve their own
// key set from a local HTTP server, overriding this before they boot the app (plan.md Phase 03).
process.env.SUPABASE_URL ??= 'http://127.0.0.1:54321';
process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'test-service-role-key';
