import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  InsufficientPermissionException,
  UnauthenticatedException,
} from '../common/errors/app-exceptions.js';
import { REQUIRED_PERMISSION_KEY } from './decorators/require-permission.decorator.js';

/**
 * Enforces `@RequirePermission()`. Routes without it are left to `JwtAuthGuard`, which has already
 * established that the caller is a live member. Permissions come only from `role_permissions`
 * rows — no role bypasses this check, Super Admin included (ADR 0005 §5).
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string>(
      REQUIRED_PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) return true;

    const { principal } = context.switchToHttp().getRequest<Request>();
    // Only reachable if a route is both @Public() and @RequirePermission(): a wiring mistake, and
    // refusing is the safe reading of it.
    if (!principal) throw new UnauthenticatedException();

    if (!principal.permissions.includes(required)) {
      throw new InsufficientPermissionException(required);
    }
    return true;
  }
}
