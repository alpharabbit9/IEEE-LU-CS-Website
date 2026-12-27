/**
 * Creates the storage buckets this application needs, or updates their settings (ADR 0013 §3).
 *
 *   npm run build && npm run storage:setup
 *
 * Run once per Supabase project. Re-running is safe and keeps every file. The public bucket is readable by
 * anyone, the private one by nobody without a signed link; both are writable only with the service-role key; the size and type limits repeat the API's own checks.
 */
import { pathToFileURL } from 'node:url';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { createServiceClient } from '../common/supabase/service-client.js';
import { PRIVATE_BUCKET, PUBLIC_BUCKET } from '../storage/storage.service.js';

const REQUEST_TIMEOUT_MS = 20_000;
/** The largest is a gallery photo as the camera wrote it. */
const MAX_FILE_BYTES = 15 * 1024 * 1024;

async function main(): Promise<void> {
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
    const { data: buckets, error } = await storage.listBuckets();
    if (error) throw error;
    for (const [bucket, isPublic] of [
      [PUBLIC_BUCKET, true],
      [PRIVATE_BUCKET, false],
    ] as const) {
      const settings = {
        public: isPublic,
        fileSizeLimit: MAX_FILE_BYTES,
        allowedMimeTypes: [
          'image/png',
          'image/jpeg',
          'image/webp',
          'application/pdf',
        ],
      };
      // An existing bucket is brought up to date: event reports added PDFs in Phase 20.
      const exists = buckets.some(({ name }) => name === bucket);
      const saved = exists
        ? await storage.updateBucket(bucket, settings)
        : await storage.createBucket(bucket, settings);
      if (saved.error) throw saved.error;
      process.stdout.write(
        `Bucket "${bucket}" ${exists ? 'updated' : 'created'}.\n`,
      );
    }
  } finally {
    await app.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    process.stderr.write(
      `Storage setup failed: ${error instanceof Error ? error.message : 'unknown error'}\n`,
    );
    process.exit(1);
  });
}
