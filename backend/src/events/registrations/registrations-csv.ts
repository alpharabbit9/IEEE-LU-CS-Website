import type { RegistrationRowDto } from './registration.dto.js';

const WHEN = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Dhaka',
  dateStyle: 'short',
  timeStyle: 'short',
});

/**
 * One quoted CSV cell. Spreadsheets run a cell that starts with = + - @ as a formula, and anyone can
 * type one into the public form; a leading apostrophe makes it plain text (OWASP CSV injection).
 */
export function csvCell(value: string | null): string {
  const text = value ?? '';
  const safe = /^[\s]*[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** EVT-17. Starts with a byte order mark, without which Excel garbles Bengali names. */
export function registrationsCsv(rows: readonly RegistrationRowDto[]): string {
  const lines = [
    [
      'Name',
      'Email',
      'Student or member ID',
      'Department',
      'Batch',
      'Phone',
      'Signed-in member',
      'Registered (Bangladesh time)',
    ],
    ...rows.map((row) => [
      row.name,
      row.email,
      row.studentId,
      row.department,
      row.batch,
      row.phone,
      row.memberId ? 'Yes' : 'No',
      WHEN.format(new Date(row.registeredAt)),
    ]),
  ];
  return `\uFEFF${lines.map((cells) => cells.map(csvCell).join(',')).join('\r\n')}\r\n`;
}
