import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { EnvironmentVariables } from '../config/env.validation.js';
import { trustedClientIp } from './client-ip.js';

/**
 * Counts requests per visitor. Browsers reach the API through the Next.js server, so without this
 * every visitor would share that server's address, and one of them could use up the limit for all.
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  // A property, not a constructor parameter: ThrottlerGuard owns its constructor.
  @Inject(ConfigService)
  private readonly config!: ConfigService<EnvironmentVariables, true>;

  protected override async getTracker(req: Request): Promise<string> {
    const secret = this.config.get('PROXY_SHARED_SECRET', { infer: true });
    return trustedClientIp(req.headers, secret) ?? super.getTracker(req);
  }
}
