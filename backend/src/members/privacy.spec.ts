import { describe, expect, it } from '@jest/globals';
import { PRIVACY_DEFAULTS, readPrivacy } from './privacy.js';

describe('readPrivacy (PRIV-02, PRIV-04)', () => {
  it.each([[{}], [null], ['x'], [{ email: 'yes', phone: 1 }]])(
    'falls back to the defaults for %j',
    (stored) => {
      expect(readPrivacy(stored)).toEqual(PRIVACY_DEFAULTS);
    },
  );

  it('keeps stored choices and drops unknown keys', () => {
    expect(readPrivacy({ email: true, batch: false, admin: true })).toEqual({
      ...PRIVACY_DEFAULTS,
      email: true,
      batch: false,
    });
  });
});
