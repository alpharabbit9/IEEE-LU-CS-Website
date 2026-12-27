import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, jest } from '@jest/globals';
import type { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../../common/config/env.validation.js';
import type { JsonLogger } from '../../common/logging/json-logger.service.js';
import { contactMessageEmail } from './contact-message.template.js';
import { EmailNotSentError, EmailService } from './email.service.js';

const INPUT = {
  name: 'Ann <b>',
  email: 'ann@example.org',
  subject: 'Hello\r\nBcc: everyone@example.org',
  message: '<script>alert(1)</script>\nSecond line & more',
};

function service(env: Record<string, unknown>) {
  const log = jest.fn();
  const config = { get: (key: string) => env[key] };
  return {
    log,
    email: new EmailService(
      config as unknown as ConfigService<EnvironmentVariables, true>,
      { log } as unknown as JsonLogger,
    ),
  };
}

describe('contactMessageEmail', () => {
  const email = contactMessageEmail(INPUT);

  it('keeps the subject on one line', () => {
    expect(email.subject).toBe(
      'Website message: Hello Bcc: everyone@example.org',
    );
  });

  it('escapes everything the visitor typed in the HTML part', () => {
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(email.html).toContain('Ann &lt;b&gt;');
    expect(email.text).toContain(INPUT.message);
  });
});

describe('EmailService without an API key', () => {
  it('writes the email to the sink and logs no personal data', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'email-sink-'));
    const { email, log } = service({
      NODE_ENV: 'development',
      EMAIL_FROM: 'Chapter <web@example.org>',
      EMAIL_SINK_DIR: directory,
    });
    await email.send({
      to: 'chapter@example.org',
      replyTo: INPUT.email,
      ...contactMessageEmail(INPUT),
    });
    const [file] = await readdir(directory);
    const written = JSON.parse(
      await readFile(path.join(directory, file), 'utf8'),
    );
    expect(written).toMatchObject({
      from: 'Chapter <web@example.org>',
      to: 'chapter@example.org',
      replyTo: INPUT.email,
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain('example.org');
  });

  it('refuses in production instead of writing a file', async () => {
    const { email } = service({ NODE_ENV: 'production' });
    await expect(
      email.send({ to: 'x@example.org', ...contactMessageEmail(INPUT) }),
    ).rejects.toThrow(EmailNotSentError);
  });
});
