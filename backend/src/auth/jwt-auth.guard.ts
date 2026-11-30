import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UnauthenticatedException } from '../common/errors/app-exceptions.js';
import {
  IDENTIFY_IF_SIGNED_IN_KEY,
  IS_PUBLIC_KEY,
} from './decorators/public.decorator.js';
import { JwtVerifierService } from './jwt-verifier.service.js';
import { PrincipalService } from './principal.service.js';

const BEARER_PREFIX = /^Bearer (.+)$/;

/**
 * Global guard: every route requires a valid Supabase access token unless it is `@Public()`.
 * On success the resolved principal is attached to the request for the permission guard and the
 * `@CurrentPrincipal()` decorator.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: JwtVerifierService,
    private readonly principals: PrincipalService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<Request>();
    const token = BEARER_PREFIX.exec(request.headers.authorization ?? '')?.[1];

    if (isPublic) {
      const identify = this.reflector.getAllAndOverride<boolean>(
        IDENTIFY_IF_SIGNED_IN_KEY,
        [context.getHandler(), context.getClass()],
      );
      if (identify && token) await this.identifyQuietly(request, token);
      return true;
    }

    if (!token) {
      throw new UnauthenticatedException(
        'An Authorization: Bearer token is required.',
      );
    }

    const userId = await this.verifier.verify(token);
    request.principal = await this.principals.resolve(userId);
    return true;
  }

  /** `@IdentifyIfSignedIn()`: any failure leaves the caller anonymous. */
  private async identifyQuietly(request: Request, token: string) {
    try {
      const userId = await this.verifier.verify(token);
      request.principal = await this.principals.resolve(userId);
    } catch {
      request.principal = undefined;
    }
  }
}
