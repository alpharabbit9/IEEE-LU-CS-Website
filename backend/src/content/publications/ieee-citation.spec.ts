import { describe, expect, it } from '@jest/globals';
import { normaliseDoi } from './doi.js';
import { type Citable, ieeeCitation } from './ieee-citation.js';

const work = (change: Partial<Citable>): Citable => ({
  title: 'Sorting faster',
  authors: ['Ada Mary Lovelace'],
  type: 'JOURNAL',
  venue: 'IEEE Trans. Comput.',
  publicationDate: '2025-06-15',
  doi: null,
  ...change,
});

describe('ieeeCitation', () => {
  it('writes a journal article with its DOI', () => {
    expect(ieeeCitation(work({ doi: '10.1109/5.771073' }))).toBe(
      'A. M. Lovelace, “Sorting faster,” IEEE Trans. Comput., Jun. 2025, doi: 10.1109/5.771073.',
    );
  });

  it('writes the other types in their own way', () => {
    expect(
      ieeeCitation(work({ type: 'CONFERENCE', venue: 'Proc. ICCIT' })),
    ).toBe('A. M. Lovelace, “Sorting faster,” in Proc. ICCIT, Jun. 2025.');
    expect(ieeeCitation(work({ type: 'POSTER', venue: 'ICCIT 2025' }))).toBe(
      'A. M. Lovelace, “Sorting faster,” poster presented at ICCIT 2025, Jun. 2025.',
    );
    expect(
      ieeeCitation(work({ type: 'THESIS', venue: 'Leading University' })),
    ).toBe(
      'A. M. Lovelace, “Sorting faster,” thesis, Leading University, 2025.',
    );
    expect(ieeeCitation(work({ type: 'PREPRINT', venue: 'arXiv' }))).toBe(
      'A. M. Lovelace, “Sorting faster,” arXiv, Jun. 2025.',
    );
  });

  it.each([
    [['Ada Lovelace', 'Alan Turing'], 'A. Lovelace and A. Turing, '],
    [
      ['Ada Lovelace', 'Alan Turing', 'Jean-Paul Sartre'],
      'A. Lovelace, A. Turing, and J.-P. Sartre, ',
    ],
    [Array<string>(7).fill('Md. Rahim Uddin'), 'M. R. Uddin et al., '],
    [['Émile Zola'], 'É. Zola, '],
    [['Plato'], 'Plato, '],
  ])('lists %j', (authors, start) => {
    expect(ieeeCitation(work({ authors })).startsWith(start)).toBe(true);
  });

  it('keeps the mark of a title that has one', () => {
    expect(ieeeCitation(work({ title: 'Can machines think?' }))).toContain(
      '“Can machines think?” IEEE',
    );
    expect(ieeeCitation(work({ title: 'Sorting.' }))).toContain('“Sorting,”');
  });
});

describe('normaliseDoi', () => {
  it.each([
    'https://doi.org/10.1/a',
    'http://dx.doi.org/10.1/a',
    'doi: 10.1/a',
    ' 10.1/a ',
  ])('reduces %j to its name', (value) => {
    expect(normaliseDoi({ value })).toBe('10.1/a');
  });

  it('treats a blank as none', () => {
    expect(normaliseDoi({ value: ' ' })).toBeNull();
  });
});
