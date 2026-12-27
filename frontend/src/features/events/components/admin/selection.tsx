import { useState } from 'react';

/** Rows ticked in a table. */
export interface Selection {
  ids: ReadonlySet<string>;
  toggle: (ids: readonly string[], isOn: boolean) => void;
  clear: () => void;
}

export function useSelection(): Selection {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  return {
    ids,
    toggle: (changed, isOn) =>
      setIds((current) => {
        const next = new Set(current);
        for (const id of changed) {
          if (isOn) next.add(id);
          else next.delete(id);
        }
        return next;
      }),
    clear: () => setIds(new Set()),
  };
}

// The label around the box makes the whole 44px square the target.
const TARGET = '-m-sm flex size-11 cursor-pointer items-center justify-center';
const BOX = 'size-4 cursor-pointer accent-primary-500';

export function SelectAll({
  rows,
  selection,
}: {
  rows: readonly { id: string }[];
  selection: Selection;
}) {
  const chosen = rows.filter(({ id }) => selection.ids.has(id)).length;
  return (
    <label className={TARGET}>
      <input
        type="checkbox"
        aria-label="Select everyone on this page"
        className={BOX}
        checked={chosen > 0 && chosen === rows.length}
        ref={(box) => {
          if (box) box.indeterminate = chosen > 0 && chosen < rows.length;
        }}
        onChange={({ target }) =>
          selection.toggle(
            rows.map(({ id }) => id),
            target.checked,
          )
        }
      />
    </label>
  );
}

export function SelectRow({
  id,
  name,
  selection,
}: {
  id: string;
  name: string;
  selection: Selection;
}) {
  return (
    <label className={TARGET}>
      <input
        type="checkbox"
        aria-label={`Select ${name}`}
        className={BOX}
        checked={selection.ids.has(id)}
        onChange={({ target }) => selection.toggle([id], target.checked)}
      />
    </label>
  );
}
