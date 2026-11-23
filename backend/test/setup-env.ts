// Runs before every test file. Secrets such as DATABASE_URL come from backend/.env.test (preferred)
// or backend/.env; only non-secret values are pinned here.
process.env.NODE_ENV = 'test';
process.env.FRONTEND_ORIGIN ??= 'http://localhost:3000';
process.env.LOG_LEVEL ??= 'silent';

// Auth configuration so AppModule's environment validation passes in every suite. These are
// throwaway test values, never a real Supabase project: the authorization suite signs its own
// tokens and serves its own JWKS from a local HTTP server (plan.md Phase 03, "Out of scope").
process.env.SUPABASE_URL ??= 'http://127.0.0.1:54321';
process.env.SUPABASE_JWT_SECRET ??= 'local-test-hs256-secret-not-a-real-key';
