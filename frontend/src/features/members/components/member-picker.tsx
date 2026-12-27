import { SearchPicker } from '@/components/shared/search-picker';
import { placeText } from '../member-text';
import type { MemberOption } from '../types';
import { MemberAvatar } from './member-avatar';

/** Finds a member by name. */
export function MemberPicker(props: {
  /** The address that finds members; each section of the dashboard has its own, for its admins. */
  source: string;
  label: string;
  hint?: string;
  /** Members already chosen. */
  exclude?: readonly string[];
  onPick: (member: MemberOption) => void;
}) {
  return (
    <SearchPicker<MemberOption> noun={['member', 'members']} {...props}>
      {(member) => (
        <>
          <MemberAvatar
            name={member.fullName}
            photoUrl={member.photoUrl}
            sizes="32px"
            className="size-8 rounded-pill type-caption"
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate type-body text-primary">
              {member.fullName}
            </span>
            <span className="truncate type-small text-muted">
              {placeText(member.department, member.batch)}
            </span>
          </span>
        </>
      )}
    </SearchPicker>
  );
}
