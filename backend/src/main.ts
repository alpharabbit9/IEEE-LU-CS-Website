import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { EnvironmentVariables } from './common/config/env.validation.js';
import { JsonLogger } from './common/logging/json-logger.service.js';
import { startMonitoring } from './common/monitoring/sentry.js';

async function bootstrap(): Promise<void> {
  // abortOnError: false makes an invalid environment reject here, so it ends in one readable fatal
  // line below instead of Nest calling process.abort().
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    abortOnError: false,
  });
  const config =
    app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  startMonitoring({
    dsn: config.get('SENTRY_DSN', { infer: true }),
    environment: config.get('APP_ENV', { infer: true }),
    release: config.get('APP_VERSION', { infer: true }),
  });
  configureApp(app);
  // Hosts stop a server with SIGTERM: finish what is running and close the database.
  app.enableShutdownHooks();

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  app.get(JsonLogger).log(`Backend listening on port ${port}`, 'Bootstrap');
}

bootstrap().catch((error: unknown) => {
  const reason =
    error instanceof Error ? error.message : 'Unknown startup error';
  process.stderr.write(
    `${JSON.stringify({ level: 'error', message: 'Backend failed to start', reason })}\n`,
  );
  process.exit(1);
});
