import { emailLayout, escapeHtml, singleLine } from './email-template.js';
import type { EmailContent } from './email.types.js';

export interface ContactMessageEmail {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/** Tells the chapter about a message from the contact form (CON-02). */
export function contactMessageEmail(input: ContactMessageEmail): EmailContent {
  const name = singleLine(input.name);
  const subject = singleLine(input.subject);
  const footer = `Reply to this email to answer ${name} directly.`;
  return {
    subject: `Website message: ${subject}`,
    text: `From: ${name} <${input.email}>\nSubject: ${subject}\n\n${input.message}\n\n${footer}\n`,
    html: emailLayout(
      subject,
      `<p style="margin:0 0 16px">From ${escapeHtml(name)} (${escapeHtml(input.email)})</p>
<p style="margin:0 0 16px;white-space:pre-wrap">${escapeHtml(input.message)}</p>
<p style="margin:0">${escapeHtml(footer)}</p>`,
    ),
  };
}
