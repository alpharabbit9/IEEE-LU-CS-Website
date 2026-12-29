interface PolicyOptions {
  nonce: string;
  /** Pictures come from there, and photos are sent straight to it (ADR 0035 §2). */
  supabaseUrl: string;
  /** Where browser errors go; undefined when monitoring is off. */
  sentryDsn: string | undefined;
  isDevelopment: boolean;
}

/**
 * Content-Security-Policy (ADR 0041). Only scripts carrying this request's nonce run, so markup that
 * slipped into a text could still do nothing. Styles stay open: React and Framer Motion write them
 * into elements.
 */
export function contentSecurityPolicy({
  nonce,
  supabaseUrl,
  sentryDsn,
  isDevelopment,
}: PolicyOptions): string {
  const storage = new URL(supabaseUrl).origin;
  const sentry = sentryDsn ? ` ${new URL(sentryDsn).origin}` : '';
  return [
    "default-src 'self'",
    // The 3D robot on Home needs WebAssembly; 'wasm-unsafe-eval' allows that and no script eval.
    // The development server rebuilds code with eval; a built website never does.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDevelopment ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${storage}`,
    "font-src 'self'",
    `connect-src 'self' ${storage}${sentry}${isDevelopment ? ' ws:' : ''}`,
    'frame-src https://www.youtube-nocookie.com https://player.vimeo.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/** Sent with every answer, files included. */
export const STATIC_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
];

/** Only where https is certain: a browser remembers it for a year. */
export const HTTPS_ONLY_HEADER = {
  key: 'Strict-Transport-Security',
  value: 'max-age=31536000; includeSubDomains',
};
