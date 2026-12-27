/**
 * Copies every uploaded file to a folder; a database backup holds none of them (plan.md Phase 46).
 *
 *   npm run build && npm run storage:export -- <folder>
 *
 * Running it again fetches only what is missing: a stored file never changes under its name. The
 * folder also holds private files (achievement proofs): keep it as safe as the database backup.
 */
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '../common/supabase/service-client.js';
import { PRIVATE_BUCKET, PUBLIC_BUCKET } from '../storage/storage.service.js';

const REQUEST_TIMEOUT_MS = 60_000;
const PAGE_SIZE = 100;

type Bucket = ReturnType<SupabaseClient['storage']['from']>;

/** Every file below a folder. Supabase lists one level at a time; a folder is an entry without id. */
async function* listFiles(bucket: Bucket, folder = ''): AsyncGenerator<string> {
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await bucket.list(folder, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    });
    if (error) throw error;
    for (const { id, name } of data) {
      const file = folder ? `${folder}/${name}` : name;
      if (id) yield file;
      else yield* listFiles(bucket, file);
    }
    if (data.length < PAGE_SIZE) return;
  }
}

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  );

export async function exportBucket(
  bucket: Bucket,
  target: string,
): Promise<{ copied: number; present: number }> {
  const count = { copied: 0, present: 0 };
  const root = path.resolve(target);
  for await (const name of listFiles(bucket)) {
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep)) {
      throw new Error(`Refusing to write outside the folder: ${name}`);
    }
    if (await exists(file)) {
      count.present += 1;
      continue;
    }
    const { data, error } = await bucket.download(name);
    if (error) throw error;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(await data.arrayBuffer()));
    count.copied += 1;
  }
  return count;
}

async function main(): Promise<void> {
  const folder = process.argv[2];
  if (!folder) throw new Error('Say which folder to copy to.');
  const { AppModule } = await import('../app.module.js');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const { storage } = createServiceClient(
      app.get(ConfigService),
      REQUEST_TIMEOUT_MS,
    );
    for (const name of [PUBLIC_BUCKET, PRIVATE_BUCKET]) {
      const { copied, present } = await exportBucket(
        storage.from(name),
        path.join(folder, name),
      );
      process.stdout.write(
        `Bucket "${name}": ${copied} copied, ${present} already there.\n`,
      );
    }
  } finally {
    await app.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    process.stderr.write(
      `Export failed: ${error instanceof Error ? error.message : 'unknown error'}\n`,
    );
    process.exit(1);
  });
}
