import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { EnvironmentVariables } from '../../common/config/env.validation.js';
import { JsonLogger } from '../../common/logging/json-logger.service.js';
import type { OutgoingEmail } from './email.types.js';

/** The provider refused or could not be reached. Never carries the address or the content. */
export class EmailNotSentError extends Error {
  constructor(readonly reason: string) {
    super(`Email not sent: ${reason}`);
    this.name = 'EmailNotSentError';
  }
}

/**
 * The only way the application sends email (Architecture §43, RD-19). Without an API key, outside
 * production, each email becomes a file in EMAIL_SINK_DIR, so it can be read and tested without
 * reaching anyone. In production a missing key is an error, never a silent file.
 */
@Injectable()
export class EmailService {
  private readonly resend: Resend | null;

  constructor(
    private readonly config: ConfigService<EnvironmentVariables, true>,
    private readonly logger: JsonLogger,
  ) {
    const key = config.get('RESEND_API_KEY', { infer: true });
    this.resend = key ? new Resend(key) : null;
  }

  /** Throws `EmailNotSentError`; the caller decides whether that matters to its user. */
  async send(email: OutgoingEmail): Promise<void> {
    if (this.resend) return this.deliver(this.resend, email);
    if (this.config.get('NODE_ENV', { infer: true }) === 'production') {
      throw new EmailNotSentError('RESEND_API_KEY is not set');
    }
    return this.writeToSink(email);
  }

  /**
   * For an email that only accompanies something already saved: a failure is logged with
   * `context` (ids, never personal data) and nothing is thrown.
   */
  async trySend(
    email: OutgoingEmail,
    context: Record<string, string>,
  ): Promise<void> {
    try {
      await this.send(email);
    } catch (error) {
      this.logger.error(
        'Email not sent',
        {
          ...context,
          reason:
            error instanceof EmailNotSentError ? error.reason : 'unexpected',
        },
        'EmailService',
      );
    }
  }

  private async deliver(resend: Resend, email: OutgoingEmail): Promise<void> {
    const { data, error } = await resend.emails.send({
      from: this.config.getOrThrow('EMAIL_FROM', { infer: true }),
      ...email,
    });
    // The provider's message can quote the address, so only its error name is kept.
    if (error) throw new EmailNotSentError(error.name);
    this.logger.log('Email sent', { providerId: data.id }, 'EmailService');
  }

  private async writeToSink(email: OutgoingEmail): Promise<void> {
    const directory = path.resolve(
      this.config.get('EMAIL_SINK_DIR', { infer: true }),
    );
    const file = `${Date.now()}-${randomUUID()}.json`;
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, file),
      JSON.stringify(
        {
          from: this.config.get('EMAIL_FROM', { infer: true }) ?? null,
          ...email,
        },
        null,
        2,
      ),
    );
    this.logger.log('Email written to the sink', { file }, 'EmailService');
  }
}
