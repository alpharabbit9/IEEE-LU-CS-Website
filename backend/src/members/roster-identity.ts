/**
 * How a sign-up is matched against the club roster (ADR 0006 §2–3). IEEE IDs are compared trimmed
 * and lower-cased, so the roster's `lm62220` and a typed `LM62220` are the same member.
 */
export function normalizeIeeeId(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Lower-cases, drops dots and collapses whitespace, so "Md. Emon Elias" and "md  emon elias" match.
 * Spelling is not relaxed: "Mohammed" and "Mohammad" stay different people.
 */
export function normalizePersonName(value: string): string {
  return value.toLowerCase().replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
}

export function namesMatch(rosterName: string, typedName: string): boolean {
  const roster = normalizePersonName(rosterName);
  return roster.length > 0 && roster === normalizePersonName(typedName);
}
