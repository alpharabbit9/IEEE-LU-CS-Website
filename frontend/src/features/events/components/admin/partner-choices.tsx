import { Checkbox } from '@/components/ui/checkbox';
import { TextLink } from '@/components/ui/text-link';

/** The organisations behind an event (SPO-05): a plain list, because a chapter has a few dozen. */
export function PartnerChoices({
  partners,
  chosen,
  onChange,
}: {
  partners: { id: string; name: string }[];
  chosen: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-sm">
      <legend className="mb-xs type-body font-medium text-primary">
        Sponsors and partners
      </legend>
      {partners.length === 0 ? (
        <p className="type-small text-muted">
          None yet. Add them under{' '}
          <TextLink href="/dashboard/sponsors">Sponsors</TextLink> or
          Collaborations.
        </p>
      ) : (
        <div className="grid max-h-56 gap-x-md overflow-y-auto overscroll-contain rounded-sm border border-border p-md sm:grid-cols-2">
          {partners.map(({ id, name }) => (
            <Checkbox
              key={id}
              label={name}
              checked={chosen.includes(id)}
              onChange={({ target }) =>
                onChange(
                  target.checked
                    ? [...chosen, id]
                    : chosen.filter((one) => one !== id),
                )
              }
            />
          ))}
        </div>
      )}
    </fieldset>
  );
}
