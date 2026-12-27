import { emailLayout, escapeHtml } from './email-template.js';
import type { EmailContent } from './email.types.js';

/**
 * To the applicant (APP-04). None of them repeats what the form contained: anyone can type any
 * address there, and the chapter must not be made to send a stranger's words to it.
 */
function toApplicant(heading: string, paragraphs: string[]): EmailContent {
  return {
    subject: `${heading} | IEEE CS LU SB Chapter`,
    text: `${paragraphs.join('\n\n')}\n`,
    html: emailLayout(
      heading,
      paragraphs
        .map((text) => `<p style="margin:0 0 16px">${escapeHtml(text)}</p>`)
        .join('\n'),
    ),
  };
}

export const applicationReceivedEmail = () =>
  toApplicant('We received your application', [
    'Thank you for applying to join the IEEE Computer Society Leading University Student Branch Chapter.',
    'We will review your application and email you when there is a decision.',
    'If you did not apply, you can ignore this email.',
  ]);

export const applicationApprovedEmail = () =>
  toApplicant('Welcome to the chapter', [
    'Your application to join the IEEE Computer Society Leading University Student Branch Chapter was approved.',
    'A second email invites you to set a password for your member account. If it has not arrived in a few minutes, check your spam folder.',
  ]);

export const applicationRejectedEmail = () =>
  toApplicant('About your application', [
    'Thank you for your interest in the IEEE Computer Society Leading University Student Branch Chapter.',
    'We are not able to accept your application this time. You are welcome to apply again.',
  ]);
