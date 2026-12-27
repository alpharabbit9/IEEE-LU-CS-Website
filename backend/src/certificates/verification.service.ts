import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { chapterToday, toDateText } from '../common/dates.js';
import { ChapterName } from './render/chapter-name.service.js';
import { occasionOf, WITH_NAMES } from './certificate-record.js';
import type { CertificateType } from './certificate-types.js';
import type { VerificationDto } from './dto/verification.dto.js';
import { readVerificationCode } from './verification-code.js';

const INVALID: VerificationDto = {
  status: 'INVALID',
  recipient: null,
  title: null,
  type: null,
  event: null,
  issueDate: null,
  issuedBy: null,
  revokedOn: null,
};

/** CER-04, CER-07: the answer for anyone who holds a code. The reason for revoking stays inside. */
@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chapter: ChapterName,
  ) {}

  async verify(text: string): Promise<VerificationDto> {
    const code = readVerificationCode(text);
    const row =
      code &&
      (await this.prisma.certificate.findUnique({
        where: { verificationCode: code },
        include: WITH_NAMES,
      }));
    if (!row) return INVALID;
    return {
      status: row.revokedAt ? 'REVOKED' : 'VALID',
      recipient: row.member.fullName,
      title: row.title,
      type: row.certificateType as CertificateType,
      event: occasionOf(row),
      issueDate: toDateText(row.issueDate),
      issuedBy: await this.chapter.get(),
      revokedOn: row.revokedAt && toDateText(chapterToday(row.revokedAt)),
    };
  }
}
