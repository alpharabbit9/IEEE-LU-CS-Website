import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { UnauthenticatedException } from '../../common/errors/app-exceptions.js';
import type { Principal } from '../principal.js';

/**
 * The principal `JwtAuthGuard` resolved for this request. Throws if the route is `@Public()`,
 * because then there is nothing to inject — a route needing the caller must be authenticated.
 */
export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Principal => {
    const { principal } = context.switchToHttp().getRequest<Request>();
    if (!principal) throw new UnauthenticatedException();
    return principal;
  },
);
