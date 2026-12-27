import { readFileSync } from 'node:fs';
import path from 'node:path';

export type Mode = 'light' | 'dark';
export type Viewport = 'mobile' | 'desktop';

const STYLES_DIR = path.join(process.cwd(), 'src', 'styles');

export function readStyleFile(name: string): string {
  return readFileSync(path.join(STYLES_DIR, name), 'utf8');
}

type Declarations = Record<string, string>;
type Block = { selector: string; declarations: Declarations };

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function parseDeclarations(body: string): Declarations {
  const declarations: Declarations = {};
  for (const match of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    declarations[match[1]] = match[2].replace(/\s+/g, ' ').trim();
  }
  return declarations;
}

// A deliberately small block parser: tokens.css only nests rules inside @media.
function parseBlocks(css: string, parents: string, blocks: Block[]): void {
  let index = 0;
  while (index < css.length) {
    const open = css.indexOf('{', index);
    if (open === -1) return;

    const selector = css.slice(index, open).trim();
    let depth = 1;
    let close = open + 1;
    while (depth > 0 && close < css.length) {
      if (css[close] === '{') depth++;
      if (css[close] === '}') depth--;
      close++;
    }
    const body = css.slice(open + 1, close - 1);

    if (selector.startsWith('@media')) {
      parseBlocks(body, `${parents}${selector} `, blocks);
    } else {
      blocks.push({
        selector: `${parents}${selector}`.trim(),
        declarations: parseDeclarations(body),
      });
    }
    index = close;
  }
}

function tokenBlocks(): Block[] {
  const blocks: Block[] = [];
  parseBlocks(stripComments(readStyleFile('tokens.css')), '', blocks);
  return blocks;
}

const DESKTOP_QUERY = '@media (min-width: 64rem)';
const DARK_SELECTOR = ":root[data-theme='dark']";

/** Token declarations that only the dark block sets (no inheritance from light). */
export function darkOverrides(): Declarations {
  return tokenBlocks()
    .filter((block) => block.selector === DARK_SELECTOR)
    .reduce<Declarations>(
      (all, block) => ({ ...all, ...block.declarations }),
      {},
    );
}

/** What the same tokens become when the system asks for dark and nobody chose a theme. */
export function systemDarkOverrides(): Declarations {
  return (
    tokenBlocks().find(
      ({ selector }) =>
        selector ===
        '@media (prefers-color-scheme: dark) :root:not([data-theme])',
    )?.declarations ?? {}
  );
}

/**
 * The value of every token as the browser would resolve it: base declarations, then the desktop
 * breakpoint, then (for dark) the dark overrides. One level of var() is resolved.
 */
export function resolveTokens(
  mode: Mode,
  viewport: Viewport = 'mobile',
): Declarations {
  const blocks = tokenBlocks();
  const pick = (selector: string) =>
    blocks
      .filter((block) => block.selector.split(/,\s*/).includes(selector))
      .reduce<Declarations>(
        (all, block) => ({ ...all, ...block.declarations }),
        {},
      );

  const resolved: Declarations = {
    ...pick(':root'),
    ...pick('@theme static'),
    ...(viewport === 'desktop' ? pick(`${DESKTOP_QUERY} :root`) : {}),
    ...(mode === 'dark' ? pick(DARK_SELECTOR) : {}),
  };

  for (const [name, value] of Object.entries(resolved)) {
    resolved[name] = value.replace(
      /var\(--([a-z0-9-]+)\)/g,
      (whole, ref: string) => resolved[ref] ?? whole,
    );
  }
  return resolved;
}
