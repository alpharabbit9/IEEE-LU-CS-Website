import { describe, expect, it } from '@jest/globals';
import sharp from 'sharp';
import { cleanImage, sniffImageFormat } from './image.js';

const picture = (width = 40, height = 20) =>
  sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 250, g: 160, b: 20 },
    },
  });

/** A photo the way a phone writes it: GPS position and camera name. */
const phonePhoto = () =>
  picture()
    .withExif({
      IFD0: { Make: 'SecretCamera' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '24/1 53/1 0/1',
        GPSLongitudeRef: 'E',
        GPSLongitude: '91/1 52/1 0/1',
      },
    })
    .jpeg()
    .toBuffer();

describe('cleanImage', () => {
  it('removes GPS and every other EXIF field', async () => {
    const before = await phonePhoto();
    // The fixture really carries what must disappear: EXIF with a GPS directory (tag 0x8825).
    const exif = (await sharp(before).metadata()).exif;
    expect(exif?.includes(Buffer.from([0x25, 0x88]))).toBe(true);
    expect(before.includes('SecretCamera')).toBe(true);

    const { data, contentType, extension } = await cleanImage(before);
    const metadata = await sharp(data).metadata();
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(data.includes('SecretCamera')).toBe(false);
    expect(data.includes('Exif')).toBe(false);
    expect([contentType, extension]).toEqual(['image/jpeg', 'jpg']);
  });

  it('applies the rotation tag before dropping it', async () => {
    const { data } = await cleanImage(
      await picture().withMetadata({ orientation: 6 }).jpeg().toBuffer(),
    );
    const { width, height } = await sharp(data).metadata();
    expect([width, height]).toEqual([20, 40]);
  });

  it.each(['png', 'jpeg', 'webp'] as const)(
    'keeps %s as it is',
    async (format) => {
      const input = await picture().toFormat(format).toBuffer();
      const { data } = await cleanImage(input);
      expect(sniffImageFormat(data)).toBe(format);
    },
  );

  it('scales a very large picture down and never enlarges', async () => {
    const big = await cleanImage(await picture(3200, 800).png().toBuffer());
    expect(await sharp(big.data).metadata()).toMatchObject({
      width: 1600,
      height: 400,
    });
    const small = await cleanImage(await picture(10, 10).png().toBuffer());
    expect((await sharp(small.data).metadata()).width).toBe(10);
  });

  it('drops anything appended to the picture', async () => {
    const png = await picture().png().toBuffer();
    const { data } = await cleanImage(
      Buffer.concat([png, Buffer.from('<script>alert(1)</script>')]),
    );
    expect(data.includes('<script>')).toBe(false);
  });

  it.each([
    ['an SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')],
    ['a GIF', Buffer.from('GIF89a')],
    ['HTML', Buffer.from('<!doctype html><script>alert(1)</script>')],
    [
      'PNG bytes followed by rubbish',
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]),
    ],
    ['an empty file', Buffer.alloc(0)],
  ])('refuses %s', async (_label, input) => {
    await expect(cleanImage(input)).rejects.toMatchObject({
      response: { code: 'UNSUPPORTED_IMAGE' },
    });
  });
});
