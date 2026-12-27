/**
 * Turns an audit row's before/after payloads into a list of changed fields that a committee member
 * can read (ADM-01): no raw JSON, no internal ids, and nothing private (AGENTS.md §10).
 */

export interface AuditChange {
  /** The payload key, for example `role` or `scopes`; the dashboard turns it into a label. */
  field: string;
  /** Display text, or null when the field was not set on that side. Null when redacted. */
  before: string | null;
  after: string | null;
  /** True when the field changed but holds private data, so neither value is shown. */
  redacted: boolean;
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type Payload = Record<string, Json>;

/**
 * Payload keys that describe how the change happened rather than what changed. They are shown as
 * the entry's context (`via`), the actor (`source`) or what the entry is about (`subject`, a record's
 * public name), never as a changed field.
 */
export const META_KEYS = new Set(['source', 'via', 'subject']);

/**
 * Private columns (schema.md §6, ADR 0004) and credentials. Compared after lower-casing and
 * dropping `_`/`-`, so `student_id` and `studentId` both match.
 */
const SENSITIVE_EXACT = new Set([
  'email',
  'phone',
  'studentid',
  'ieeeid',
  'adminnotes',
  'notes',
  'ipaddress',
  'useragent',
]);
const SENSITIVE_PARTS = ['password', 'token', 'secret', 'apikey', 'privatekey'];

const normalizeKey = (key: string) => key.toLowerCase().replace(/[_-]/g, '');

export function isSensitiveKey(key: string): boolean {
  const normalized = normalizeKey(key);
  return (
    SENSITIVE_EXACT.has(normalized) ||
    SENSITIVE_PARTS.some((part) => normalized.includes(part))
  );
}

/** `id`, `userId`, `member_id`: links between records, which mean nothing to a reader. */
export function isIdentifierKey(key: string): boolean {
  return key === 'id' || /Id$/.test(key) || /_id$/i.test(key);
}

export function computeChanges(before: unknown, after: unknown): AuditChange[] {
  const old = asPayload(before);
  const now = asPayload(after);
  const fields = [...new Set([...Object.keys(old), ...Object.keys(now)])];
  const changes: AuditChange[] = [];

  for (const field of fields) {
    if (META_KEYS.has(field)) continue;
    const from = old[field] ?? null;
    const to = now[field] ?? null;
    if (sameValue(from, to)) continue;

    // Private before identifier: `studentId` and `ieeeId` are private data, not internal links.
    if (isSensitiveKey(field)) {
      changes.push({ field, before: null, after: null, redacted: true });
      continue;
    }
    if (isIdentifierKey(field)) {
      // A new record names its links only to identify itself; the entry's subject already says
      // who. A link that moved from one record to another is a real change, shown without ids.
      if (field in old && field in now) {
        changes.push({ field, before: null, after: null, redacted: true });
      }
      continue;
    }
    changes.push({
      field,
      before: formatValue(from),
      after: formatValue(to),
      redacted: false,
    });
  }
  return changes;
}

/** The `via` note a flow left on the payload, for example `admin-invite`. */
export function readVia(after: unknown): string | null {
  const via = asPayload(after).via;
  return typeof via === 'string' && via.length > 0 ? via : null;
}

/** The system operation that wrote a row with no human actor (ADR 0005 §4). */
export function readSource(after: unknown): string | null {
  const source = asPayload(after).source;
  return typeof source === 'string' && source.length > 0 ? source : null;
}

/** The public name of the record, for records that are not members. */
export function readSubject(after: unknown): string | null {
  const subject = asPayload(after).subject;
  return typeof subject === 'string' && subject.length > 0 ? subject : null;
}

const MAX_VALUE_LENGTH = 500;

/** Plain text for a value: lists joined with commas, nested private keys hidden. */
export function formatValue(value: Json): string | null {
  if (value === null) return null;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return truncate(value);
  if (Array.isArray(value)) {
    const parts = value
      .map(formatValue)
      .filter((part): part is string => part !== null);
    return parts.length === 0 ? null : truncate(parts.join(', '));
  }
  const parts = Object.entries(value).flatMap(([key, inner]) => {
    if (isIdentifierKey(key) || META_KEYS.has(key)) return [];
    if (isSensitiveKey(key)) return [`${key}: hidden`];
    const text = formatValue(inner);
    return text === null ? [] : [`${key}: ${text}`];
  });
  return parts.length === 0 ? null : truncate(parts.join('; '));
}

function truncate(text: string): string {
  return text.length > MAX_VALUE_LENGTH
    ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…`
    : text;
}

function asPayload(value: unknown): Payload {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Payload)
    : {};
}

function sameValue(a: Json, b: Json): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
