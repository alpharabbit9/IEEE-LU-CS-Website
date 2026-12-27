import { emailLayout, escapeHtml, singleLine } from './email-template.js';
import type { EmailContent } from './email.types.js';

/** To the author, when a review has a result (SUB-04). `lines` are plain text. */
export function reviewResultEmail(
  heading: string,
  lines: readonly string[],
): EmailContent {
  return {
    subject: `${singleLine(heading)} | IEEE CS LU SB Chapter`,
    text: `${lines.join('\n\n')}\n`,
    html: emailLayout(
      heading,
      lines
        .map(
          (line) =>
            `<p style="margin:0 0 16px;white-space:pre-wrap">${escapeHtml(line)}</p>`,
        )
        .join('\n'),
    ),
  };
}
