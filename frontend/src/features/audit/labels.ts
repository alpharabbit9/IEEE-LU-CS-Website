import { roleLabel } from '@/features/admin-accounts/roles';
import type { AuditChange, AuditEntry } from './types';

/**
 * Plain language for audit entries (ADM-01): no codes, no JSON, no database words. The codes come
 * from the API; an unknown one is still shown readably, so a later phase's actions never break
 * the page before it adds its wording here.
 */

/** Filter options. Backend `AuditAction`; an action appears once a phase writes it. */
export const ACTION_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'CREATE', label: 'Added' },
  { value: 'UPDATE', label: 'Changed' },
  { value: 'DELETE', label: 'Deleted' },
  { value: 'RESTORE', label: 'Restored' },
  { value: 'PUBLISH', label: 'Published' },
  { value: 'UNPUBLISH', label: 'Unpublished' },
  { value: 'APPROVE', label: 'Approved' },
  { value: 'REJECT', label: 'Rejected' },
  { value: 'RETURN', label: 'Returned for changes' },
  { value: 'ISSUE', label: 'Issued' },
  { value: 'REVOKE', label: 'Revoked' },
  { value: 'ROLE_ASSIGN', label: 'Role given' },
  { value: 'ROLE_REMOVE', label: 'Role removed' },
  { value: 'STATUS_CHANGE', label: 'Status changed' },
];

/** Backend `AuditEntityType`. */
export const ENTITY_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'member', label: 'Member records' },
  { value: 'user_role', label: 'Roles' },
  { value: 'admin_scopes', label: 'Admin sections' },
  { value: 'partner', label: 'Sponsors and collaborations' },
  { value: 'event', label: 'Events' },
  { value: 'event_category', label: 'Event categories' },
  { value: 'position', label: 'Positions' },
  { value: 'session', label: 'Sessions' },
  { value: 'position_title', label: 'Position titles' },
  { value: 'achievement', label: 'Achievements' },
  { value: 'certificate', label: 'Certificates' },
  { value: 'team', label: 'Teams' },
  { value: 'application', label: 'Applications' },
  { value: 'contact_message', label: 'Contact messages' },
  { value: 'site_setting', label: 'Website settings' },
  { value: 'navigation_item', label: 'Menu links' },
  { value: 'navigation_order', label: 'Menu order' },
];

const VERBS: Record<string, string> = {
  CREATE: 'Added',
  UPDATE: 'Changed',
  DELETE: 'Deleted',
  RESTORE: 'Restored',
  PUBLISH: 'Published',
  UNPUBLISH: 'Unpublished',
  APPROVE: 'Approved',
  REJECT: 'Rejected',
  RETURN: 'Returned',
  ISSUE: 'Issued',
  REVOKE: 'Revoked',
  STATUS_CHANGE: 'Changed the status of',
};

const RECORDS: Record<string, string> = {
  member: 'the member record',
  user_role: 'a role',
  admin_scopes: 'the admin sections',
  partner: 'the partner',
  event: 'the event',
  event_category: 'the event category',
  position: 'the position',
  session: 'the session',
  position_title: 'the position title',
  team: 'the team',
  achievement: 'the achievement',
  certificate: 'a certificate',
  post: 'the post',
  project: 'the project',
  publication: 'the publication',
  gallery_album: 'the album',
  gallery_item: 'the photo or video',
  history_entry: 'the history entry',
  application: 'an application to join',
  contact_message: 'a contact message',
  site_setting: 'the website settings',
  navigation_item: 'a menu link',
  navigation_order: 'the order of a menu',
};

/** Records with a name of their own: "Changed the partner Acme", not "… of Acme". */
const NAMED_RECORDS = new Set([
  'partner',
  'event',
  'event_category',
  'position',
  'session',
  'position_title',
  'team',
  'achievement',
  'post',
  'project',
  'publication',
]);

const FIELDS: Record<string, string> = {
  role: 'Role',
  scopes: 'Sections',
  fullName: 'Full name',
  preferredName: 'Preferred name',
  slug: 'Profile address',
  membershipStatus: 'Membership status',
  userId: 'Linked sign-in account',
  email: 'Email',
  phone: 'Phone',
  studentId: 'Student ID',
  ieeeId: 'IEEE ID',
  bio: 'Bio',
  photoUrl: 'Photo',
  links: 'Links',
  joiningDate: 'Joining date',
  alumniSince: 'Alumni since',
  ieeeMembershipStatus: 'IEEE membership',
  ieeeCsMembershipStatus: 'IEEE Computer Society membership',
  privateDetails: 'Private details',
  logoUrl: 'Logo',
  isFeatured: 'Featured',
  startAt: 'Start',
  endAt: 'End',
  isOnline: 'Online',
  onlineUrl: 'Link to join',
  bannerUrl: 'Banner',
  reportContent: 'Report',
  reportFileUrl: 'Report PDF',
  isActive: 'In use',
  member: 'Member',
  team: 'Team',
  session: 'Session',
  startDate: 'First day',
  endDate: 'Last day',
  responsibilities: 'Responsibilities',
  isCurrent: 'Current session',
  level: 'Row on the team page',
  showParticipants: 'Names on the event page',
  participants: 'Participants',
  registrationEnabled: 'Registration',
  registrationOpenAt: 'Registration opens',
  registrationCloseAt: 'Registration closes',
  capacity: 'Number of places',
  registrationFields: 'Questions of the registration form',
};

const VIAS: Record<string, string> = {
  'admin-invite': 'Admin invitation',
  dashboard: 'Members page',
};

/** "fullName" / "full_name" / "full-name" → "Full name". */
export function humanize(text: string): string {
  const words = text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function fieldLabel(field: string): string {
  return FIELDS[field] ?? humanize(field);
}

export function viaLabel(via: string): string {
  return VIAS[via] ?? humanize(via);
}

export function recordLabel(entityType: string): string {
  return (
    ENTITY_OPTIONS.find(({ value }) => value === entityType)?.label ??
    humanize(entityType)
  );
}

/** Role and section codes inside a value ("GALLERY, EVENTS") become words. */
export function valueText(value: string): string {
  return value
    .split(', ')
    .map((part) => {
      if (!/^[A-Z][A-Z0-9_]*$/.test(part)) return part;
      const role = roleLabel(part);
      return role === part ? humanize(part) : role;
    })
    .join(', ');
}

function changed(entry: AuditEntry, field: string): AuditChange | undefined {
  return entry.changes.find((change) => change.field === field);
}

/** One sentence, starting with a verb; the "Who" column names the actor. */
export function describeEntry(entry: AuditEntry): string {
  const subject = entry.subject?.name;
  const role = changed(entry, 'role');

  if (entry.action === 'ROLE_ASSIGN' && role?.after) {
    const label = valueText(role.after);
    return subject
      ? `Gave ${subject} the ${label} role`
      : `Gave the ${label} role`;
  }
  if (entry.action === 'ROLE_REMOVE' && role?.before) {
    const label = valueText(role.before);
    return subject
      ? `Removed the ${label} role from ${subject}`
      : `Removed the ${label} role`;
  }
  if (entry.entityType === 'admin_scopes' && entry.action === 'UPDATE') {
    return subject
      ? `Changed the sections ${subject} manages`
      : 'Changed an admin’s sections';
  }
  if (entry.entityType === 'member' && entry.action === 'CREATE') {
    return subject ? `Added ${subject} as a member` : 'Added a member';
  }

  const verb = VERBS[entry.action] ?? humanize(entry.action);
  const record = RECORDS[entry.entityType] ?? 'a record';
  if (subject && NAMED_RECORDS.has(entry.entityType)) {
    return `${verb} ${record} ${subject}`;
  }
  return subject ? `${verb} ${record} of ${subject}` : `${verb} ${record}`;
}

/** "Role: not set → Executive Admin", or "Email: changed (hidden for privacy)". */
export function describeChange(change: AuditChange): {
  label: string;
  text: string;
} {
  const label = fieldLabel(change.field);
  if (change.redacted) return { label, text: 'changed (hidden for privacy)' };
  // The API names the private fields that changed, never what they hold (ADR 0019 §7).
  if (change.field === 'privateDetails' && change.after) {
    const names = change.after.split(', ').map(fieldLabel).join(', ');
    return { label, text: `${names} changed (hidden for privacy)` };
  }
  const before = change.before === null ? 'not set' : valueText(change.before);
  const after = change.after === null ? 'not set' : valueText(change.after);
  return { label, text: `${before} → ${after}` };
}
