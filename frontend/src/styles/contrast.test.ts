import { resolveTokens, type Mode } from './parse-css-tokens';

// WCAG 2.1 contrast of the token pairs design.md documents (§2.4, §9, §10): normal text needs 4.5:1,
// large text and UI components 3:1, in both modes.

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

type Claim = { fg: string; bg: string; min: number; use: string };

const TEXT = 4.5;
const UI = 3;

const CLAIMS: Claim[] = [
  { fg: 'text-primary', bg: 'bg-page', min: TEXT, use: 'body copy' },
  {
    fg: 'text-primary',
    bg: 'surface-card',
    min: TEXT,
    use: 'body copy on cards',
  },
  { fg: 'text-secondary', bg: 'bg-page', min: TEXT, use: 'supporting copy' },
  {
    fg: 'text-secondary',
    bg: 'surface-card',
    min: TEXT,
    use: 'supporting copy on cards',
  },
  {
    fg: 'text-inverse',
    bg: 'surface-inverse',
    min: TEXT,
    use: 'header and dark bars',
  },
  { fg: 'text-on-primary', bg: 'primary-50', min: TEXT, use: 'tinted fills' },
  { fg: 'text-on-primary', bg: 'primary-500', min: TEXT, use: 'buttons' },
  { fg: 'text-on-primary', bg: 'primary-600', min: TEXT, use: 'button hover' },
  {
    fg: 'text-on-primary',
    bg: 'primary-700',
    min: TEXT,
    use: 'button pressed',
  },
  { fg: 'text-muted', bg: 'bg-page', min: TEXT, use: 'captions, timestamps' },
  { fg: 'text-muted', bg: 'surface-card', min: TEXT, use: 'captions on cards' },
  { fg: 'success-500', bg: 'success-50', min: TEXT, use: 'status badge' },
  { fg: 'warning-500', bg: 'warning-50', min: TEXT, use: 'status badge' },
  { fg: 'danger-500', bg: 'danger-50', min: TEXT, use: 'status badge' },
  {
    fg: 'neutral-500',
    bg: 'bg-page',
    min: TEXT,
    use: 'status text on the page',
  },
  {
    fg: 'neutral-500',
    bg: 'surface-card',
    min: TEXT,
    use: 'status text on cards',
  },
  { fg: 'text-primary', bg: 'bg-page', min: UI, use: 'focus ring on the page' },
  {
    fg: 'text-primary',
    bg: 'surface-card',
    min: UI,
    use: 'focus ring on cards',
  },
  {
    fg: 'text-inverse',
    bg: 'surface-inverse',
    min: UI,
    use: 'focus ring on dark bars',
  },
  { fg: 'danger-500', bg: 'bg-page', min: TEXT, use: 'form error text' },
  {
    fg: 'danger-500',
    bg: 'surface-card',
    min: TEXT,
    use: 'form error text on cards',
  },
  {
    fg: 'border-strong',
    bg: 'surface-card',
    min: UI,
    use: 'form field outline',
  },
  {
    fg: 'border-strong',
    bg: 'bg-page',
    min: UI,
    use: 'form field outline on the page',
  },
];

describe.each(['light', 'dark'] as Mode[])(
  'contrast in the %s theme',
  (mode) => {
    const tokens = resolveTokens(mode);

    it.each(CLAIMS)('$fg on $bg ($use) reaches $min:1', ({ fg, bg, min }) => {
      expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(min);
    });

    // design.md §10: primary > secondary > muted, so the three text levels stay distinct.
    it.each(['bg-page', 'surface-card'])(
      'keeps the text hierarchy on %s',
      (surface) => {
        const ratio = (token: string) =>
          contrastRatio(tokens[token], tokens[surface]);
        expect(ratio('text-primary')).toBeGreaterThan(ratio('text-secondary'));
        expect(ratio('text-secondary')).toBeGreaterThan(ratio('text-muted'));
      },
    );
  },
);

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });
});
