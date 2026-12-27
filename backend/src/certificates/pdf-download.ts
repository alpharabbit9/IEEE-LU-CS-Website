import { StreamableFile } from '@nestjs/common';

export const pdfDownload = ({ file, name }: { file: Buffer; name: string }) =>
  new StreamableFile(file, {
    type: 'application/pdf',
    disposition: `attachment; filename="${name}"`,
    length: file.length,
  });
