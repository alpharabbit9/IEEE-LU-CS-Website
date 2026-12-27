import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { exportBucket } from './export-storage.js';

/** Lists one level at a time and pages like Supabase does. */
function bucketWith(files: string[]) {
  const list = (folder: string, { limit = 100, offset = 0 }) => {
    const prefix = folder ? `${folder}/` : '';
    const names = new Map<string, string | null>();
    for (const file of files.filter((one) => one.startsWith(prefix))) {
      const [name, ...rest] = file.slice(prefix.length).split('/');
      names.set(name, rest.length ? null : file);
    }
    const all = [...names].map(([name, id]) => ({ name, id }));
    return Promise.resolve({
      data: all.slice(offset, offset + limit),
      error: null,
    });
  };
  const download = (name: string) =>
    Promise.resolve({ data: new Blob([name]), error: null });
  return { list, download } as unknown as Parameters<typeof exportBucket>[0];
}

describe('exportBucket', () => {
  let folder: string;
  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), 'export-'));
  });
  afterEach(() => rm(folder, { recursive: true }));

  it('copies every file, also from deep folders and later pages, only once', async () => {
    const many = Array.from({ length: 230 }, (_, n) => `gallery/a/${n}.webp`);
    const bucket = bucketWith(['logo.png', ...many]);

    expect(await exportBucket(bucket, folder)).toEqual({
      copied: 231,
      present: 0,
    });
    expect(
      await readFile(path.join(folder, 'gallery/a/229.webp'), 'utf8'),
    ).toBe('gallery/a/229.webp');
    expect(await exportBucket(bucket, folder)).toEqual({
      copied: 0,
      present: 231,
    });
  });

  it('never writes outside the folder', async () => {
    await expect(
      exportBucket(bucketWith(['..\\..\\evil.txt', '../evil.txt']), folder),
    ).rejects.toThrow();
  });
});
