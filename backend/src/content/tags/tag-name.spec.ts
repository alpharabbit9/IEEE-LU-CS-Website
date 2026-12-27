import { describe, expect, it } from '@jest/globals';
import { cleanTagName, tagSlug } from './tag-name.js';

describe('tags', () => {
  it('sees one tag however it is typed', () => {
    const typed = [
      'Machine Learning',
      ' machine   learning ',
      '#Machine-Learning',
    ];
    expect(new Set(typed.map(tagSlug))).toEqual(new Set(['machine-learning']));
    expect(cleanTagName('  #Machine   Learning ')).toBe('Machine Learning');
  });

  it('keeps languages apart that differ only in their signs', () => {
    expect(['C', 'C++', 'C#', 'Node.js'].map(tagSlug)).toEqual([
      'c',
      'c-plus-plus',
      'c-sharp',
      'node-js',
    ]);
  });
});
