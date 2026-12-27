/** The same rules as the API's `readVerificationCode`: Crockford's base 32, 26 characters. */
const PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/**
 * What someone typed or pasted, as the code it means; null when it cannot be one. A pasted address
 * of the verification page works too.
 */
export function readVerificationCode(text: string): string | null {
  const code = (text.split('/verify/').at(-1) ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  return PATTERN.test(code) ? code : null;
}

/** In groups, for reading: "ABCDE-FGHJK-…". The check ignores the dashes. */
export function groupCode(code: string): string {
  return code.match(/.{1,5}/g)?.join('-') ?? code;
}
