import { Search } from 'lucide-react';
import Form from 'next/form';
import { Button } from '@/components/ui/button';
import { CARD } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { TextLink } from '@/components/ui/text-link';
import { cn } from '@/lib/utils';

interface PeopleFilter {
  name: string;
  label: string;
  /** What the empty choice says. */
  all: string;
  value: string;
  options: readonly (string | { slug: string; name: string })[];
}

/** A plain GET form, so every result has an address to share and it works without JavaScript. */
export function PeopleFilters({
  action,
  label,
  search,
  selects,
}: {
  action: string;
  label: string;
  /** Left out where there is no name to search for. */
  search?: string;
  selects: PeopleFilter[];
}) {
  const values = [search ?? '', ...selects.map(({ value }) => value)];
  // A filter nobody can use yet is left out, unless the address asks for it.
  const shown = selects.filter(
    ({ value, options }) => value || options.length > 0,
  );
  return (
    <Form
      action={action}
      role="search"
      aria-label={label}
      // A new set of fields per result, so they always show what is being filtered.
      key={values.join('|')}
      className={cn(
        CARD,
        'relative z-10 -mt-2xl grid items-end gap-md p-lg shadow-md sm:grid-cols-2 lg:grid-cols-3',
      )}
    >
      {search !== undefined && (
        <div className="flex flex-col gap-xs">
          <Label htmlFor="search">Name</Label>
          <Input
            id="search"
            name="search"
            type="search"
            autoComplete="off"
            maxLength={100}
            defaultValue={search}
          />
        </div>
      )}
      {shown.map(({ name, label: text, all, value, options }) => (
        <div key={name} className="flex flex-col gap-xs">
          <Label htmlFor={name}>{text}</Label>
          <NativeSelect id={name} name={name} defaultValue={value}>
            <option value="">{all}</option>
            {options.map((option) => {
              const [key, title] =
                typeof option === 'string'
                  ? [option, option]
                  : [option.slug, option.name];
              return (
                <option key={key} value={key}>
                  {title}
                </option>
              );
            })}
          </NativeSelect>
        </div>
      ))}
      <div className="flex items-center gap-md">
        <Button type="submit" className="flex-1">
          <Search aria-hidden strokeWidth={1.5} className="size-5" />
          Search
        </Button>
        {values.some(Boolean) && <TextLink href={action}>Clear</TextLink>}
      </div>
    </Form>
  );
}
