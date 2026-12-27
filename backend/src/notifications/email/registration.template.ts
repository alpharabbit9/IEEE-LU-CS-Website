import { emailLayout, escapeHtml, singleLine } from './email-template.js';
import type { EmailContent } from './email.types.js';

const WHEN = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  dateStyle: 'full',
  timeStyle: 'short',
});

export interface RegisteredEvent {
  title: string;
  startAt: Date;
  venue: string | null;
  isOnline: boolean;
}

/**
 * Confirms a registration (EVT-16). It repeats only the event, never what the form contained: anyone
 * can type any address there.
 */
export function registrationConfirmedEmail(
  event: RegisteredEvent,
): EmailContent {
  const title = singleLine(event.title);
  const place = [event.venue, event.isOnline && 'Online']
    .filter(Boolean)
    .join(' and ');
  const lines = [
    `You are registered for ${title}.`,
    `When: ${WHEN.format(event.startAt)} (Bangladesh time)`,
    ...(place ? [`Where: ${singleLine(place)}`] : []),
    'If you did not register, you can ignore this email.',
  ];
  return {
    subject: `You are registered: ${title} | IEEE CS LU SB Chapter`,
    text: `${lines.join('\n\n')}\n`,
    html: emailLayout(
      'You are registered',
      lines
        .map((line) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`)
        .join('\n'),
    ),
  };
}
