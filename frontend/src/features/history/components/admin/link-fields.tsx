'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { SearchPicker } from '@/components/shared/search-picker';
import { buttonClassName } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { HISTORY_API } from '../../hooks/use-history';
import { LINK_KINDS } from '../../links';
import type { ChosenLinks } from '../../schemas';
import type { LinkKind, LinkOption } from '../../types';

const KINDS = Object.keys(LINK_KINDS) as LinkKind[];

/** What the entry is about, one record of each kind (HIS-03). */
export function LinkFields({
  links,
  onChange,
}: {
  links: ChosenLinks;
  onChange: (links: ChosenLinks) => void;
}) {
  const [kind, setKind] = useState<LinkKind>('EVENT');
  const { noun } = LINK_KINDS[kind];
  const chosen = KINDS.filter((one) => links[one]);
  return (
    <fieldset className="flex flex-col gap-sm">
      <legend className="mb-xs type-small font-medium text-primary">
        Linked records (optional)
      </legend>
      {chosen.length > 0 && (
        <ul className="flex flex-col gap-xs">
          {chosen.map((one) => {
            const { icon: Icon, label } = LINK_KINDS[one];
            const { title, isPublic } = links[one]!;
            return (
              <li
                key={one}
                className="flex items-center gap-sm rounded-sm border border-border bg-surface-card py-xs pr-xs pl-md"
              >
                <Icon
                  aria-hidden
                  strokeWidth={1.5}
                  className="size-5 shrink-0 text-muted"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate type-body text-primary">
                    {title}
                  </span>
                  <span className="type-small text-muted">
                    {label}
                    {!isPublic && ', not on the website now'}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove the link to ${title}`}
                  onClick={() => onChange({ ...links, [one]: undefined })}
                  className={buttonClassName('ghost', undefined, 'icon')}
                >
                  <X aria-hidden strokeWidth={1.5} className="size-5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="grid gap-md sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-xs">
          <Label htmlFor="entry-link-kind">Kind of record</Label>
          <NativeSelect
            id="entry-link-kind"
            value={kind}
            onChange={({ target }) => setKind(target.value as LinkKind)}
          >
            {KINDS.map((one) => (
              <option key={one} value={one}>
                {LINK_KINDS[one].label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <SearchPicker<LinkOption>
          key={kind}
          source={`${HISTORY_API}/link-options?kind=${kind}`}
          label={`Find ${/^[aeiou]/.test(noun[0]) ? 'an' : 'a'} ${noun[0]}`}
          noun={noun}
          exclude={links[kind] ? [links[kind].id] : []}
          onPick={({ id, title }) =>
            onChange({ ...links, [kind]: { id, title, isPublic: true } })
          }
        >
          {(option) => (
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-md">
              <span className="truncate type-body text-primary">
                {option.title}
              </span>
              <span className="type-small text-muted">{option.year}</span>
            </span>
          )}
        </SearchPicker>
      </div>
    </fieldset>
  );
}
