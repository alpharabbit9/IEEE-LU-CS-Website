import { randomBytes } from 'node:crypto';

/** Crockford's base 32: no I, L, O or U, so a code survives being read aloud and typed from paper. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 26;
const PATTERN = new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`);

/** 26 characters of 5 random bits: 130 bits, from the operating system (CER-03). */
export function newVerificationCode(): string {
  // 256 is a multiple of 32, so every character is equally likely.
  return Array.from(
    randomBytes(CODE_LENGTH),
    (byte) => ALPHABET[byte % 32],
  ).join('');
}

/** What someone typed, as the code it means; null when it cannot be one. */
export function readVerificationCode(text: string): string | null {
  const code = text
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  return PATTERN.test(code) ? code : null;
}
