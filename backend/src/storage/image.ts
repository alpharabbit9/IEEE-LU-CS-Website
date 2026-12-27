import sharp from 'sharp';
import { UnsupportedImageException } from './storage.errors.js';

/** Longest side kept unless a caller asks for more. Larger pictures are scaled down; smaller ones are never enlarged. */
const MAX_SIDE = 1600;
/** Refuses "decompression bombs": tiny files that unpack into enormous pictures. */
const MAX_PIXELS = 40_000_000;

const FORMATS = {
  png: { extension: 'png', contentType: 'image/png' },
  jpeg: { extension: 'jpg', contentType: 'image/jpeg' },
  webp: { extension: 'webp', contentType: 'image/webp' },
} as const;

export type ImageFormat = keyof typeof FORMATS;

export interface CleanImage {
  data: Buffer;
  extension: string;
  contentType: string;
  width: number;
  height: number;
}

/** The format by its leading bytes. The client's file name and MIME type are never consulted. */
export function sniffImageFormat(data: Buffer): ImageFormat | null {
  if (
    data
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return 'jpeg';
  }
  if (
    data.toString('latin1', 0, 4) === 'RIFF' &&
    data.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

/**
 * Decodes and re-encodes an uploaded picture. Only pixels survive: EXIF, GPS position, comments and
 * anything appended to the file are gone (AGENTS.md §8). The photo's rotation tag is applied first.
 */
export async function cleanImage(
  input: Buffer,
  maxSide = MAX_SIDE,
): Promise<CleanImage> {
  const format = sniffImageFormat(input);
  if (!format) throw new UnsupportedImageException();
  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_PIXELS })
      .autoOrient()
      .resize({
        width: maxSide,
        height: maxSide,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .toFormat(format)
      .toBuffer({ resolveWithObject: true });
    return {
      data,
      width: info.width,
      height: info.height,
      ...FORMATS[format],
    };
  } catch {
    // The right first bytes, but not a readable picture.
    throw new UnsupportedImageException();
  }
}
