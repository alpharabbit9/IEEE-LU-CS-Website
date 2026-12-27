import { Injectable } from '@nestjs/common';
import { isFromBot } from '../common/bot-check/bot-check.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { JsonLogger } from '../common/logging/json-logger.service.js';
import {
  type ContactMessageEmail,
  contactMessageEmail,
} from '../notifications/email/contact-message.template.js';
import { EmailService } from '../notifications/email/email.service.js';
import { SiteSettingsService } from '../settings/site-settings.service.js';
import type { CreateContactMessageDto } from './dto/create-contact-message.dto.js';

/** Messages from the public contact form (CON-02). */
@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SiteSettingsService,
    private readonly email: EmailService,
    private readonly logger: JsonLogger,
  ) {}

  /** Stores first; the email follows on its own, so a slow provider never keeps the visitor waiting. */
  async submit(dto: CreateContactMessageDto): Promise<void> {
    if (isFromBot(dto)) return;

    const { name, email, subject, message } = dto;
    const { id } = await this.prisma.contactMessage.create({
      data: { name, email, subject, message },
      select: { id: true },
    });
    void this.notifyChapter(id, { name, email, subject, message });
  }

  /** The message is stored and visible in the dashboard whatever happens here. */
  private async notifyChapter(
    id: string,
    message: ContactMessageEmail,
  ): Promise<void> {
    const to = await this.chapterEmail();
    if (!to) {
      this.logger.warn(
        'Contact message stored but not emailed: chapter.email is not available',
        { contactMessageId: id },
        'Contact',
      );
      return;
    }
    await this.email.trySend(
      { to, replyTo: message.email, ...contactMessageEmail(message) },
      { contactMessageId: id },
    );
  }

  private async chapterEmail(): Promise<string | null> {
    try {
      return (await this.settings.getPublic()).values['chapter.email'];
    } catch {
      return null;
    }
  }
}
