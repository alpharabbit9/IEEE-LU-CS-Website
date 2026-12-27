import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// design.md §12 / NFR-10: no raw colour values outside tokens.css. Tests and the token file itself
// are exempt; everything else under src/ is scanned.

const SRC = path.join(process.cwd(), 'src');
const SCANNED = /\.(css|ts|tsx|mdx)$/;
const EXEMPT = (file: string) =>
  file.endsWith(`${path.sep}styles${path.sep}tokens.css`) ||
  // Drawn on the server without a stylesheet; seo.test.ts holds it to the tokens.
  file.endsWith(`${path.sep}seo${path.sep}share-colors.ts`) ||
  /\.test\.(ts|tsx)$/.test(file);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => SCANNED.test(file) && !EXEMPT(file));
}

const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const COLOR_FUNCTION = /\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/gi;
// Tailwind's default palette is removed (theme.css), so these classes would silently do nothing.
const DEFAULT_PALETTE =
  /\b(?:bg|text|border|ring|fill|stroke|outline|from|via|to)-(?:white|black|(?:slate|gray|zinc|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/g;

// `max-w-md` means the `md` spacing token here (16px, theme.css), not Tailwind's 28rem: it once made
// the side panel unreadable. Widths use the numeric scale. Comments naming the trap are skipped.
const SPACING_AS_WIDTH =
  /(?<!`)\b(?:max-w|min-w|w|basis)-(?:xs|sm|md|lg|xl|[2-4]xl)(?=[\s'"])/g;

describe('no raw colours outside tokens.css', () => {
  const files = sourceFiles(SRC);

  it('scans the source tree', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each([
    ['hex colours', HEX],
    ['rgb()/hsl()/oklch() colours', COLOR_FUNCTION],
    ['default Tailwind palette classes', DEFAULT_PALETTE],
    ['spacing tokens used as widths', SPACING_AS_WIDTH],
  ] as const)('has no %s', (_label, pattern) => {
    const offenders = files.flatMap((file) => {
      const found = readFileSync(file, 'utf8').match(pattern);
      return found ? [`${path.relative(SRC, file)}: ${found.join(', ')}`] : [];
    });

    expect(offenders).toEqual([]);
  });
});
