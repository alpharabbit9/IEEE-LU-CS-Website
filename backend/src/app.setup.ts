import {
  INestApplication,
  NotFoundException,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { EnvironmentVariables } from './common/config/env.validation.js';
import { JsonLogger } from './common/logging/json-logger.service.js';
import { requestLogging } from './common/logging/request-logging.middleware.js';
import { createValidationPipe } from './common/validation/create-validation-pipe.js';

export const API_PREFIX = 'api';
export const SWAGGER_PATH = `${API_PREFIX}/docs`;

/**
 * Everything that needs the application instance. `main.ts` and the integration tests both call it
 * so tests exercise the same pipeline as production.
 */
export function configureApp(app: INestApplication): void {
  const config =
    app.get<ConfigService<EnvironmentVariables, true>>(ConfigService);
  const logger = app.get(JsonLogger);

  app.useLogger(logger);
  // First, so that even rejected requests (CORS, 404, 429) carry an id and get logged.
  app.use(requestLogging(logger));
  app.use(helmet());
  app.enableCors({ origin: config.get('FRONTEND_ORIGIN', { infer: true }) });

  // Nest's own 404 handler only covers paths under the global prefix; without this, any other path
  // would get Express's default HTML page instead of the error envelope.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    const insidePrefix =
      req.path === `/${API_PREFIX}` || req.path.startsWith(`/${API_PREFIX}/`);
    next(
      insidePrefix
        ? undefined
        : new NotFoundException(`Cannot ${req.method} ${req.path}`),
    );
  });

  app.setGlobalPrefix(API_PREFIX);
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(createValidationPipe());

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('IEEE CS LU SB Chapter API')
        .setDescription(
          'REST API of the IEEE Computer Society Leading University Student Branch Chapter website.',
        )
        .setVersion('1')
        // The Next.js proxy (RD-06) attaches the Supabase access token as a bearer token; the
        // backend reads nothing else for identity (ADR 0005).
        .addBearerAuth(
          {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Supabase access token.',
          },
          'bearer',
        )
        .build(),
    );
    SwaggerModule.setup(SWAGGER_PATH, app, document);
  }
}
