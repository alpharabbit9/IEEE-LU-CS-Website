/**
 * design.md §9 Card and §5 elevation: `surface-card`, `radius-md`, `border`, `shadow-sm`. The hairline
 * keeps the edge visible in the dark theme, where shadows barely read. Combine with `cn`, so a panel
 * can raise itself with `shadow-md`.
 */
export const CARD = 'rounded-md border border-border bg-surface-card shadow-sm';

/** Added to a card that leads somewhere, and only to those: it lifts under the pointer. */
export const CARD_LINK =
  'transition-[translate,box-shadow,border-color] duration-base ease-out hover:border-border-strong hover:shadow-md motion-safe:hover:-translate-y-1';
