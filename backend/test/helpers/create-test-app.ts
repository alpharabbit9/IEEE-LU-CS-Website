import type { INestApplication, ModuleMetadata, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { configureApp } from '../../src/app.setup.js';

/**
 * Boots the real AppModule through the same `configureApp` as production. AppModule validates the
 * environment when it is first imported, so a test that needs different variables sets them on
 * `process.env` before calling this (each test file has its own module registry).
 *
 * `controllers` adds test-only routes, for example to exercise validation before a real endpoint
 * with a DTO exists, or to guard a route before any shipped endpoint needs a permission.
 * `imports` makes a feature module's exported providers injectable into those controllers, since
 * AppModule itself exports nothing.
 */
export async function createTestApp(
  options: {
    controllers?: Type<unknown>[];
    imports?: ModuleMetadata['imports'];
  } = {},
): Promise<INestApplication> {
  const { AppModule } = await import('../../src/app.module.js');
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule, ...(options.imports ?? [])],
    controllers: options.controllers ?? [],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}
