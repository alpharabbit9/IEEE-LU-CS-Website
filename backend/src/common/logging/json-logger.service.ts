import { Injectable, LoggerService } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from '../config/env.validation.js';
import { getRequestId } from './request-context.js';

type Level = 'debug' | 'info' | 'warn' | 'error';

const RANK: Record<Level | 'silent', number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

// Keys whose values must never reach the logs (AGENTS.md §8).
const SENSITIVE_KEY =
  /password|secret|token|authorization|cookie|api[-_]?key|service[-_]?role/i;

/**
 * One JSON object per line on stdout. Nest passes an optional stack and a context name as trailing
 * strings; a trailing plain object is merged in as extra fields.
 */
@Injectable()
export class JsonLogger implements LoggerService {
  constructor(
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  log(message: unknown, ...params: unknown[]): void {
    this.write('info', message, params);
  }

  warn(message: unknown, ...params: unknown[]): void {
    this.write('warn', message, params);
  }

  error(message: unknown, ...params: unknown[]): void {
    this.write('error', message, params);
  }

  debug(message: unknown, ...params: unknown[]): void {
    this.write('debug', message, params);
  }

  verbose(message: unknown, ...params: unknown[]): void {
    this.write('debug', message, params);
  }

  fatal(message: unknown, ...params: unknown[]): void {
    this.write('error', message, params);
  }

  private write(level: Level, message: unknown, params: unknown[]): void {
    if (RANK[level] < RANK[this.config.get('LOG_LEVEL', { infer: true })])
      return;

    const strings = params.filter(
      (param): param is string => typeof param === 'string',
    );
    const fields = Object.assign({}, ...params.filter(isPlainObject));
    const [stack, context] =
      level === 'error' && strings.length > 1
        ? strings
        : [undefined, strings.at(-1)];

    const line = {
      timestamp: new Date().toISOString(),
      level,
      message: typeof message === 'string' ? message : JSON.stringify(message),
      context,
      request_id: getRequestId(),
      version: this.config.get('APP_VERSION', { infer: true }),
      stack,
      ...fields,
    };
    process.stdout.write(`${JSON.stringify(line, redact)}\n`);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function redact(key: string, value: unknown): unknown {
  return SENSITIVE_KEY.test(key) ? '[REDACTED]' : value;
}
