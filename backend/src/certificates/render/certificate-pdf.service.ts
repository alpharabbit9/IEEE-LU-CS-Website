import { fileURLToPath } from 'node:url';
import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { toDateText } from '../../common/dates.js';
import { type CertificateRow, occasionOf } from '../certificate-record.js';
import { type CertificateType, REASONS } from '../certificate-types.js';
import { CertificateAlreadyRevokedException } from '../certificates.errors.js';
import { CertificateLinks } from './certificate-links.service.js';
import { ChapterName } from './chapter-name.service.js';

const asset = (name: string) =>
  fileURLToPath(new URL(`../../../assets/${name}`, import.meta.url));
const REGULAR = asset('fonts/Inter_400Regular.ttf');
const SEMIBOLD = asset('fonts/Inter_600SemiBold.ttf');
const LOGO = asset('ieeelogo.png');

/**
 * design.md §11: ink, one thin line of orange, the logo. Fixed here and not taken from the website's
 * colours, because printed certificates cannot follow a new theme.
 */
const INK = '#161316';
const QUIET = '#453027';
const ORANGE = '#FF6D29';

/** A4 on its side, in points. */
const [WIDTH, HEIGHT] = [841.89, 595.28];
const EDGE = 28;
const MARGIN = 72;
const TEXT_WIDTH = WIDTH - 2 * MARGIN;
const QR_SIZE = 84;

const DAY = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/** Draws the document from the record, each time it is asked for (ADR 0030 §1). */
@Injectable()
export class CertificatePdfService {
  constructor(
    private readonly links: CertificateLinks,
    private readonly chapter: ChapterName,
  ) {}

  async render(row: CertificateRow): Promise<{ file: Buffer; name: string }> {
    if (row.revokedAt) throw new CertificateAlreadyRevokedException();
    const chapter = await this.chapter.get();
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0,
      info: {
        Title: `${row.title}, ${row.member.fullName}`,
        Author: chapter,
      },
      lang: 'en',
    });
    const chunks: Buffer[] = [];
    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });
    this.draw(doc, row, chapter);
    doc.end();
    return {
      file: await done,
      name: `certificate-${row.verificationCode.slice(0, 8)}.pdf`,
    };
  }

  private draw(
    doc: PDFKit.PDFDocument,
    row: CertificateRow,
    chapter: string,
  ): void {
    doc.rect(0, 0, WIDTH, HEIGHT).fill('#FFFFFF');
    doc
      .lineWidth(1.5)
      .rect(EDGE, EDGE, WIDTH - 2 * EDGE, HEIGHT - 2 * EDGE)
      .stroke(ORANGE);
    // The lettering of the logo is white, so it stands on ink (design.md §1).
    const [logoWidth, pad] = [150, 14];
    const logoHeight = (logoWidth * 175) / 500;
    doc.rect(MARGIN, EDGE, logoWidth + 2 * pad, logoHeight + 2 * pad).fill(INK);
    doc.image(LOGO, MARGIN + pad, EDGE + pad, { width: logoWidth });

    let y = 132;
    const line = (
      text: string,
      font: string,
      size: number,
      gap: number,
      color = INK,
    ) => {
      const fitted = this.fit(doc.font(font), text, size);
      doc.fontSize(fitted).fillColor(color);
      doc.text(text, MARGIN, y, { width: TEXT_WIDTH, lineGap: 2 });
      y = doc.y + gap;
    };
    line(row.title, SEMIBOLD, 30, 26);
    line('This certificate is presented to', REGULAR, 13, 4, QUIET);
    line(row.member.fullName, SEMIBOLD, 40, 14);
    const occasion = occasionOf(row);
    if (occasion) {
      line(
        REASONS[row.certificateType as CertificateType],
        REGULAR,
        13,
        4,
        QUIET,
      );
      line(occasion, SEMIBOLD, 20, 0);
    }

    const foot = HEIGHT - EDGE - 28 - QR_SIZE;
    this.drawQr(doc, row.verificationCode, WIDTH - MARGIN - QR_SIZE, foot);
    const half = TEXT_WIDTH - QR_SIZE - 40;
    doc.font(SEMIBOLD).fontSize(12).fillColor(INK);
    doc.text(chapter, MARGIN, foot, { width: half });
    doc.font(REGULAR).fontSize(11).fillColor(QUIET);
    doc.text(
      `Issued on ${DAY.format(new Date(`${toDateText(row.issueDate)}T00:00:00Z`))}`,
      { width: half },
    );
    const url = this.links.verifyUrl(row.verificationCode);
    doc.fontSize(9).text('Check that it is genuine at', MARGIN, foot + 56, {
      width: half,
    });
    doc.fillColor(INK).text(url, { width: half, link: url });
  }

  /** Smaller letters for a long text, so that a name or a title stays within two lines. */
  private fit(doc: PDFKit.PDFDocument, text: string, size: number): number {
    let fitted = size;
    while (
      fitted > size / 2 &&
      doc.fontSize(fitted).widthOfString(text) > TEXT_WIDTH * 1.7
    ) {
      fitted -= 1;
    }
    // One line where that costs little, two where the text would become too small.
    const single = Math.floor(
      (fitted * TEXT_WIDTH) / doc.fontSize(fitted).widthOfString(text),
    );
    return single >= fitted * 0.7 ? Math.min(fitted, single) : fitted;
  }

  private drawQr(
    doc: PDFKit.PDFDocument,
    code: string,
    left: number,
    top: number,
  ): void {
    const { size, isDark } = this.links.qrModules(code);
    const cell = QR_SIZE / size;
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        if (isDark(column, row)) {
          doc.rect(left + column * cell, top + row * cell, cell, cell);
        }
      }
    }
    doc.fill(INK);
  }
}
