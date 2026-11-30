import { cn } from './utils';

describe('cn', () => {
  it('joins class names and skips falsy values', () => {
    expect(cn('px-md', false && 'hidden', ['py-sm'], undefined)).toBe(
      'px-md py-sm',
    );
  });

  it('lets the later conflicting utility win', () => {
    expect(cn('p-4', 'p-2')).toBe('p-2');
    expect(cn('rounded-md', 'rounded-lg')).toBe('rounded-lg');
  });

  it('keeps the design-token text utilities from overriding each other wrongly', () => {
    expect(cn('type-small', 'text-muted')).toBe('type-small text-muted');
    expect(cn('text-primary', 'text-secondary')).toBe('text-secondary');
    expect(cn('text-on-primary', 'type-h4')).toBe('text-on-primary type-h4');
  });

  it('resolves conflicts between the named spacing tokens', () => {
    expect(cn('p-md', 'p-lg')).toBe('p-lg');
    expect(cn('gap-sm', 'gap-xl')).toBe('gap-xl');
  });

  it('resolves the pill radius against other radii', () => {
    expect(cn('rounded-md', 'rounded-pill')).toBe('rounded-pill');
  });
});
