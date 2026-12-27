import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import QRCode from 'qrcode';
import type { EnvironmentVariables } from '../../common/config/env.validation.js';

/** Where a certificate is verified, as an address and as a QR code (CER-06). */
@Injectable()
export class CertificateLinks {
  constructor(
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  verifyUrl(code: string): string {
    return `${this.config.get('FRONTEND_ORIGIN', { infer: true })}/verify/${code}`;
  }

  /** Dark on white with a quiet edge, whatever the page around it looks like. */
  async qrImage(code: string): Promise<string> {
    const svg = await QRCode.toString(this.verifyUrl(code), {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 4,
    });
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /** The squares themselves, for drawing on paper. */
  qrModules(code: string): {
    size: number;
    isDark(x: number, y: number): boolean;
  } {
    const { modules } = QRCode.create(this.verifyUrl(code), {
      errorCorrectionLevel: 'M',
    });
    return {
      size: modules.size,
      isDark: (x, y) => modules.get(y, x) === 1,
    };
  }
}
