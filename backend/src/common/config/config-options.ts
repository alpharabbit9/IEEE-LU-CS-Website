import type { ConfigModuleOptions } from '@nestjs/config';
import { validateEnv } from './env.validation.js';

export const configModuleOptions: ConfigModuleOptions = {
  isGlobal: true,
  // `.env.test` wins over `.env` when NODE_ENV=test, so tests can target their own database.
  envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
  validate: validateEnv,
};
