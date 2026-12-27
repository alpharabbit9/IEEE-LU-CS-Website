/** Short shared caching; the frontend revalidates on the same cadence (ADR 0010 §6). */
export const PUBLIC_CACHE = 'public, max-age=60, stale-while-revalidate=300';
