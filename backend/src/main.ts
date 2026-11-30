import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { EnvironmentVariables } from './common/config/env.validation.js';
import { JsonLogger } from './common/logging/json-logger.service.js';

async function bootstrap(): Promise<void> {
  // abortOnError: false makes an invalid environment reject here, so it ends in one readable fatal
  // line below instead of Nest calling process.abort().
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    abortOnError: false,
  });
  configureApp(app);

  const port = app
    .get<ConfigService<EnvironmentVariables, true>>(ConfigService)
    .get('PORT', { infer: true });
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
