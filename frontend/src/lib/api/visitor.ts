/**
 * The visitor's address: the last entry, which the platform's own proxy adds. Earlier ones come from
 * the visitor and can say anything.
 */
function visitorAddress(headers: Headers): string | null {
  const last = headers.get('x-forwarded-for')?.split(',').at(-1);
  // Next writes IPv4 visitors of a dual-stack server as ::ffff:203.0.113.7.
  return last?.trim().replace(/^::ffff:(?=\d+\.)/, '') || null;
}

/** Tells the API who asks, so that its rate limits count each visitor and not this server (ADR 0015 §3). */
export function visitorHeaders(
  headers: Headers,
  sharedSecret: string | undefined,
): Record<string, string> {
  const address = visitorAddress(headers);
  if (!sharedSecret || !address) return {};
  return { 'x-client-ip': address, 'x-proxy-secret': sharedSecret };
}
