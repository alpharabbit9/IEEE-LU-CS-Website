import { describe, expect, it } from '@jest/globals';
import {
  newVerificationCode,
  readVerificationCode,
} from './verification-code.js';

describe('verification codes (CER-03)', () => {
  const codes = Array.from({ length: 2000 }, newVerificationCode);

  it('are 130 random bits, never repeated and in no order', () => {
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
    }
    expect([...codes].sort()).not.toEqual(codes);
    // Every one of the 32 characters turns up about equally often.
    const counts = new Map<string, number>();
    for (const char of codes.join('')) {
      counts.set(char, (counts.get(char) ?? 0) + 1);
    }
    expect(counts.size).toBe(32);
    const expected = (codes.length * 26) / 32;
    for (const count of counts.values()) {
      expect(Math.abs(count - expected)).toBeLessThan(expected * 0.25);
    }
  });

  it('are read the way people type them', () => {
    const code = '0123456789ABCDEFGHJKMNPQRS';
    expect(readVerificationCode(code)).toBe(code);
    expect(readVerificationCode(' o1234-56789 abcdefghjkmnpqrs ')).toBe(code);
    expect(readVerificationCode('0I23456789ABCDEFGHJKMNPQRS')).toBe(code);
    for (const wrong of ['', 'abc', `${code}0`, code.replace('A', 'U')]) {
      expect(readVerificationCode(wrong)).toBeNull();
    }
  });
});
