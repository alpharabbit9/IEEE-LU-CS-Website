import type { AdminSetting } from './types';

/**
 * How each known setting is presented in the form. The keys, their rules and their order come from
 * the API's registry; this adds only plain-language labels and grouping (ADM-01). A key the API
 * adds later without an entry here still shows, under "Other", labelled by its description.
 */
const PRESENTATION: Record<
  string,
  { label: string; group: string; multiline?: boolean }
> = {
  'chapter.name': { label: 'Chapter name', group: 'Chapter' },
  'chapter.university': { label: 'University', group: 'Chapter' },
  'chapter.location': { label: 'City and country', group: 'Chapter' },
  'chapter.email': { label: 'Contact email', group: 'Contact' },
  'chapter.address': {
    label: 'Postal address',
    group: 'Contact',
    multiline: true,
  },
  'chapter.facebook': { label: 'Facebook page', group: 'Social links' },
  'chapter.linkedin': { label: 'LinkedIn page', group: 'Social links' },
  'chapter.github': { label: 'GitHub organisation', group: 'Social links' },
  'footer.copyright': { label: 'Copyright line', group: 'Footer' },
};

const GROUP_ORDER = ['Chapter', 'Contact', 'Social links', 'Footer', 'Other'];

export interface SettingField extends AdminSetting {
  /** React Hook Form treats dots as nesting, so `chapter.name` becomes `chapter__name`. */
  name: string;
  label: string;
  multiline: boolean;
}

export function fieldName(key: string): string {
  return key.replaceAll('.', '__');
}

export function settingKey(name: string): string {
  return name.replaceAll('__', '.');
}

export function groupedFields(
  items: AdminSetting[],
): { group: string; fields: SettingField[] }[] {
  const fields: (SettingField & { group: string })[] = items.map((item) => {
    const presentation = PRESENTATION[item.key];
    return {
      ...item,
      name: fieldName(item.key),
      label: presentation?.label ?? item.description,
      multiline: presentation?.multiline ?? false,
      group: presentation?.group ?? 'Other',
    };
  });
  return GROUP_ORDER.map((group) => ({
    group,
    fields: fields.filter((field) => field.group === group),
  })).filter(({ fields: inGroup }) => inGroup.length > 0);
}
