/**
 * The colours of the share pictures. They are drawn on the server, where no stylesheet applies, so
 * these repeat `tokens.css`; `seo.test.ts` fails when the two differ.
 */
export const SHARE_COLORS = {
  'surface-inverse': '#161316',
  'text-inverse': '#f7eae2',
  'primary-500': '#ff6d29',
  'border-strong': '#928378',
} as const;
