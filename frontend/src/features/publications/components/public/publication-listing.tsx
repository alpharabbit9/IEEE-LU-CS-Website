import { IconTile } from '@/components/shared/icon-tile';
import { TextLink } from '@/components/ui/text-link';
import { formatDay } from '@/lib/dates';
import { PublicationIcon } from '../../type-icon';
import type { Publication } from '../../types';

/** MEM-12: the publications of one member on their profile. */
export function PublicationListing({
  publications,
}: {
  publications: Publication[];
}) {
  return (
    <ul className="flex flex-col">
      {publications.map((one) => (
        <li key={one.slug} className="flex gap-md border-t border-border py-md">
          <IconTile size="sm">
            <PublicationIcon code={one.type.code} className="size-5" />
          </IconTile>
          <div className="flex min-w-0 flex-col gap-xs">
            <h3 className="type-h4 break-words text-primary">
              {one.doi ? (
                <TextLink href={`https://doi.org/${one.doi}`}>
                  {one.title}
                </TextLink>
              ) : (
                one.title
              )}
            </h3>
            <p className="type-small text-secondary tabular-nums">
              {one.type.name} · {one.venue} ·{' '}
              <time dateTime={one.publicationDate}>
                {formatDay(one.publicationDate)}
              </time>
            </p>
            <p className="type-small text-secondary">
              {one.authors.map(({ fullName }) => fullName).join(', ')}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
