import {
  darkOverrides,
  systemDarkOverrides,
  readStyleFile,
  resolveTokens,
  type Viewport,
} from './parse-css-tokens';

// Expected values are copied from design.md §2-5 and §8. They are written out here on purpose: the
// test fails if tokens.css drifts from the document, in either direction.

const hex = (value: string) => value.toLowerCase();
const px = (value: string) => {
  const [, number, unit] = /^([\d.]+)(px|rem)$/.exec(value) ?? [];
  if (!number) throw new Error(`not a px/rem length: ${value}`);
  return unit === 'rem' ? parseFloat(number) * 16 : parseFloat(number);
};
// Whitespace-insensitive and number-canonical ("0.10" and "0.1" are the same value; formatters
// normalise one to the other).
const compact = (value: string) =>
  value
    .replace(/\s+/g, '')
    .replace(/(\.\d*?)0+(?=\D|$)/g, '$1')
    .replace(/\.(?=\D|$)/g, '');

// token -> [light, dark]; tokens with one value in design.md keep it in both modes.
const COLORS: Record<string, [light: string, dark: string]> = {
  'primary-50': ['#FFE7D9', '#FFE7D9'],
  'primary-500': ['#FF6D29', '#FF6D29'],
  'primary-600': ['#E85A1C', '#E85A1C'],
  'primary-700': ['#D6572B', '#D6572B'],
  'success-50': ['#E8F3EA', '#1C2A1E'],
  'success-500': ['#387644', '#7FC08C'],
  'warning-50': ['#FBF3E1', '#2B2415'],
  'warning-500': ['#876404', '#E6C05C'],
  'danger-50': ['#FBEAEA', '#2B1A1A'],
  'danger-500': ['#B23A3A', '#FE9F9E'],
  'neutral-500': ['#696969', '#BABABA'],
  'bg-page': ['#F7EAE2', '#453027'],
  'surface-card': ['#FFFFFF', '#5A4436'],
  'surface-inverse': ['#161316', '#161316'],
  border: ['#E3D2C6', '#6B5342'],
  'border-strong': ['#928378', '#AD9280'],
  'text-primary': ['#161316', '#F7EAE2'],
  'text-secondary': ['#453027', '#D2D2D2'],
  'text-muted': ['#696969', '#C6B6A7'],
  'text-inverse': ['#F7EAE2', '#F7EAE2'],
  'text-on-primary': ['#161316', '#161316'],
};
// Colours that design.md gives a distinct dark value: the dark block must set them explicitly.
const COLORS_WITH_DARK_VALUE = Object.entries(COLORS)
  .filter(([, [light, dark]]) => light !== dark)
  .map(([name]) => name);

const SPACING: Record<string, number> = {
  'space-xs': 4,
  'space-sm': 8,
  'space-md': 16,
  'space-lg': 24,
  'space-xl': 32,
  'space-2xl': 48,
  'space-3xl': 64,
  'space-4xl': 96,
};

const LENGTHS: Record<string, number> = {
  'radius-sm': 6,
  'radius-md': 10,
  'radius-lg': 16,
  'radius-pill': 999,
  'border-width': 1,
};

const SHADOWS: Record<string, string> = {
  'shadow-sm': '0 1px 2px rgba(36,28,20,0.06)',
  'shadow-md': '0 4px 12px rgba(36,28,20,0.10)',
  'shadow-lg': '0 12px 32px rgba(36,28,20,0.16)',
};

const MOTION: Record<string, string> = {
  'duration-fast': '120ms',
  'duration-base': '200ms',
  'duration-slow': '320ms',
  'ease-out': 'cubic-bezier(0.16,1,0.3,1)',
  'ease-in-out': 'ease-in-out',
};

// §3: style -> [desktop px, mobile px, weight, line-height]
const TYPE: Record<string, [number, number, number, number]> = {
  display: [48, 36, 600, 1.15],
  h1: [36, 30, 600, 1.2],
  h2: [28, 24, 600, 1.25],
  h3: [22, 20, 500, 1.3],
  h4: [18, 18, 500, 1.35],
  'body-lg': [18, 16, 400, 1.6],
  body: [16, 16, 400, 1.6],
  small: [14, 14, 400, 1.5],
  caption: [12, 12, 500, 1.4],
};

describe.each(['light', 'dark'] as const)('%s theme', (mode) => {
  const tokens = resolveTokens(mode);
  const modeIndex = mode === 'light' ? 0 : 1;

  it.each(Object.entries(COLORS))('defines colour token %s', (name, values) => {
    expect(tokens[name]).toBeDefined();
    expect(hex(tokens[name])).toBe(hex(values[modeIndex]));
  });

  it.each(Object.entries(SPACING))('defines %s', (name, expected) => {
    expect(px(tokens[name])).toBe(expected);
  });

  it.each(Object.entries(LENGTHS))('defines %s', (name, expected) => {
    expect(px(tokens[name])).toBe(expected);
  });

  it.each(Object.entries(SHADOWS))('defines %s', (name, expected) => {
    expect(compact(tokens[name])).toBe(compact(expected));
  });

  it.each(Object.entries(MOTION))('defines %s', (name, expected) => {
    expect(compact(tokens[name])).toBe(compact(expected));
  });
});

describe('dark theme is defined explicitly where design.md gives a dark value', () => {
  const overrides = darkOverrides();

  it.each(COLORS_WITH_DARK_VALUE)('%s has its own dark declaration', (name) => {
    expect(overrides[name]).toBeDefined();
  });
});

describe.each(['mobile', 'desktop'] as const)(
  'type scale at %s',
  (viewport) => {
    const tokens = resolveTokens('light', viewport as Viewport);

    it.each(Object.entries(TYPE))(
      '%s has the documented size, weight and line-height',
      (style, [desktop, mobile, weight, leading]) => {
        expect(px(tokens[`type-${style}-size`])).toBe(
          viewport === 'desktop' ? desktop : mobile,
        );
        expect(Number(tokens[`type-${style}-weight`])).toBe(weight);
        expect(Number(tokens[`type-${style}-leading`])).toBe(leading);
      },
    );
  },
);

describe('layout tokens', () => {
  it('uses space-md gutters on mobile and space-lg on desktop, max width 1200px', () => {
    expect(px(resolveTokens('light', 'mobile')['page-gutter'])).toBe(16);
    expect(px(resolveTokens('light', 'desktop')['page-gutter'])).toBe(24);
    expect(px(resolveTokens('light')['container-max'])).toBe(1200);
  });
});

describe('Tailwind theme mapping (theme.css)', () => {
  const theme = readStyleFile('theme.css');
  const surfaceAndBrandColors = Object.keys(COLORS).filter(
    (name) => !name.startsWith('text-'),
  );

  it.each(surfaceAndBrandColors)(
    '%s is mapped to a Tailwind colour',
    (name) => {
      expect(theme).toContain(`var(--${name})`);
    },
  );

  it.each(Object.keys(COLORS).filter((name) => name.startsWith('text-')))(
    '%s is a text utility',
    (name) => {
      expect(theme).toContain(`@utility ${name}`);
    },
  );

  it.each(Object.keys(SPACING))('%s is mapped to a spacing utility', (name) => {
    expect(theme).toContain(`var(--${name})`);
  });

  it.each(Object.keys(TYPE))('type style %s has a utility', (style) => {
    expect(theme).toContain(`@utility type-${style}`);
  });

  it('removes the default Tailwind palette so no colour bypasses the tokens', () => {
    expect(theme).toContain('--color-*: initial');
  });
});

it('is equally dark by choice and by system setting', () => {
  expect(systemDarkOverrides()).toEqual(darkOverrides());
});
