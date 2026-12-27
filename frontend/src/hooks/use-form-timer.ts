import { useCallback, useEffect, useRef } from 'react';

/**
 * Milliseconds since the form appeared, read when it is sent. The API refuses a form filled in
 * faster than any person could (ADR 0015 §1).
 */
export function useFormTimer(): () => number {
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);
  return useCallback(() => Math.round(performance.now() - shownAt.current), []);
}
