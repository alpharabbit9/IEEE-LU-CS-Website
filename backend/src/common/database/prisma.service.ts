import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { EnvironmentVariables } from '../config/env.validation.js';

const logger = new Logger('Database');

// Without a timeout an unreachable database would leave requests (and the health check) hanging.
const CONNECTION_TIMEOUT_MS = 5_000;
const TRANSACTION_START_MARGIN_MS = 5_000;

/**
 * For transactions of a dozen or more sequential statements (account provisioning, role changes
 * that also lock and audit). Prisma's 5 s default leaves too little room at remote-database round
 * trips of 100–300 ms, plus any wait on a lock. Pass it as `{ timeout }` to `$transaction`.
 */
export const MULTI_STEP_TRANSACTION_TIMEOUT_MS = 15_000;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService<EnvironmentVariables, true>) {
    super({
      adapter: new PrismaPg(
        {
          connectionString: config.get('DATABASE_URL', { infer: true }),
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        },
        {
          onPoolError: (error) =>
            logger.warn(`Idle database connection error: ${error.message}`),
        },
      ),
      // A transaction that needs a fresh pool connection must be allowed to outlast the slowest
      // connection the pool accepts, plus the BEGIN round trip. Prisma's 2 s default is shorter
      // than a cold TLS connection to a remote database (measured: transactions on new connections
      // started after 3.5–3.9 s against Neon), so concurrent transactions failed with "Unable to
      // start a transaction in the given time". A connection slower than CONNECTION_TIMEOUT_MS
      // still fails, with its own timeout error.
      transactionOptions: {
        maxWait: CONNECTION_TIMEOUT_MS + TRANSACTION_START_MARGIN_MS,
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
