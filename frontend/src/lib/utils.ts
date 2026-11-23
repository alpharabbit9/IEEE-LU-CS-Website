import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge only knows Tailwind's own scales. The design tokens that add values to a scale
// (named spacing from design.md §4, the pill radius from §5) are registered here, otherwise
// `p-md p-lg` or `rounded-md rounded-pill` would both be kept.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
      radius: ['pill'],
    },
  },
});

/** Joins class names and resolves Tailwind conflicts, the later class winning. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
