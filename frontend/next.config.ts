import type { NextConfig } from 'next';
import { PHASE_TEST } from 'next/constants';
import { getServerEnv } from './src/lib/env';

export default function nextConfig(phase: string): NextConfig {
  // Fail fast on a bad environment when the dev server starts or the app builds. Unit tests
  // provide their own values.
  if (phase !== PHASE_TEST) getServerEnv();

  return { poweredByHeader: false };
}
