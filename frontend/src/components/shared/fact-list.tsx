import { TEXT_LINK } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';
/** Label and value pairs in a panel. Web addresses become links; what is empty is left out. */
export function FactList({
  facts,
}: {
  facts: readonly (readonly [label: string, value: string | null])[];
}) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-md gap-y-sm type-small">
      {facts.map(
        ([label, value]) =>
          value && (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="break-words text-primary">
                {/^https?:\/\//.test(value) ? (
                  <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={cn(TEXT_LINK, 'break-all')}
                  >
                    {value}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  value
                )}
              </dd>
            </div>
          ),
      )}
    </dl>
  );
}
