import { describe, expect, it } from '@jest/globals';
import { registrationFields } from './registration-fields.js';
import {
  deriveRegistrationStatus,
  type RegistrationSettings,
} from './registration-state.js';
import { csvCell } from './registrations-csv.js';

const at = (day: number) => new Date(Date.UTC(2026, 5, day));
const EVENT: RegistrationSettings = {
  startAt: at(20),
  endAt: at(22),
  registrationEnabled: true,
  registrationOpenAt: at(5),
  registrationCloseAt: at(15),
  capacity: 10,
};

describe('deriveRegistrationStatus (EVT-11)', () => {
  it.each<[string, Partial<RegistrationSettings>, Date, number, string | null]>(
    [
      ['switched off', { registrationEnabled: false }, at(10), 0, null],
      ['before it opens', {}, at(4), 0, 'COMING_SOON'],
      ['full before it opens', {}, at(4), 10, 'COMING_SOON'],
      ['at the opening moment', {}, at(5), 0, 'OPEN'],
      [
        'without an opening date',
        { registrationOpenAt: null },
        at(1),
        0,
        'OPEN',
      ],
      ['one place left', {}, at(10), 9, 'OPEN'],
      ['the last place taken', {}, at(10), 10, 'FULL'],
      ['capacity lowered below the count', { capacity: 3 }, at(10), 9, 'FULL'],
      ['without a limit', { capacity: null }, at(10), 9999, 'OPEN'],
      ['at the closing moment', {}, at(15), 0, 'CLOSED'],
      ['full and over', {}, at(16), 10, 'CLOSED'],
      [
        'no closing date, before the start',
        { registrationCloseAt: null },
        at(19),
        0,
        'OPEN',
      ],
      [
        'no closing date, at the start',
        { registrationCloseAt: null },
        at(20),
        0,
        'CLOSED',
      ],
      [
        'open while the event runs',
        { registrationCloseAt: at(21) },
        at(20),
        0,
        'OPEN',
      ],
      [
        'event moved to before the closing date',
        { startAt: at(8), endAt: at(9) },
        at(9),
        0,
        'CLOSED',
      ],
    ],
  )('%s', (_name, change, now, registered, expected) => {
    expect(
      deriveRegistrationStatus(now, { ...EVENT, ...change }, registered),
    ).toBe(expected);
  });
});

describe('registrationFields', () => {
  it('always asks for a name and an email, whatever is stored', () => {
    const off = (fieldKey: string) => ({
      fieldKey,
      isEnabled: false,
      isRequired: false,
    });
    expect(
      registrationFields([off('name'), off('email'), off('batch')]).filter(
        ({ isEnabled }) => isEnabled,
      ),
    ).toEqual([
      { key: 'name', isEnabled: true, isRequired: true },
      { key: 'email', isEnabled: true, isRequired: true },
      { key: 'studentId', isEnabled: true, isRequired: false },
      { key: 'department', isEnabled: true, isRequired: false },
    ]);
  });
});

describe('csvCell', () => {
  it.each([
    ['Ayesha', '"Ayesha"'],
    [null, '""'],
    ['say "hi", ok', '"say ""hi"", ok"'],
    ['=1+1', '"\'=1+1"'],
    [' =cmd()', '"\' =cmd()"'],
    ['+880 17', '"\'+880 17"'],
    ['-1', '"\'-1"'],
    ['@SUM(A1)', '"\'@SUM(A1)"'],
  ])('writes %s safely', (value, cell) => {
    expect(csvCell(value)).toBe(cell);
  });
});
