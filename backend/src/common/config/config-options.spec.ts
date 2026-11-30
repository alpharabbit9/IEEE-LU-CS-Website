import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { ConfigModule } from '@nestjs/config';
import { configModuleOptions } from './config-options.js';

// ConfigModule.forRoot is async: an invalid environment rejects the module promise, which Nest
// awaits while bootstrapping. ignoreEnvFile keeps a developer's own .env from supplying values.
const options = { ...configModuleOptions, ignoreEnvFile: true };

describe('configModuleOptions', () => {
  let saved: NodeJS.ProcessEnv;

  beforeEach(() => {
    saved = { ...process.env };
  });

  afterEach(() => {
    process.env = saved;
  });

  it('makes ConfigModule refuse to start when required variables are missing', async () => {
    delete process.env.DATABASE_URL;
    delete process.env.FRONTEND_ORIGIN;

    await expect(ConfigModule.forRoot(options)).rejects.toThrow(
      /Invalid environment configuration:[\s\S]*DATABASE_URL/,
    );
  });

  it('starts when the required variables are present', async () => {
    process.env.DATABASE_URL = 'postgresql://user:pw@localhost:5432/db';
    process.env.FRONTEND_ORIGIN = 'http://localhost:3000';

    await expect(ConfigModule.forRoot(options)).resolves.toBeDefined();
  });
});
