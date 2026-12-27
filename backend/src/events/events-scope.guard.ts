import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ScopeService } from '../access-control/scope.service.js';

/**
 * Holds a Department Admin to the EVENTS section on every route of a controller (ROLE-02). It runs
 * after the global guards, so the permission has already been checked.
 */
@Injectable()
export class EventsScopeGuard implements CanActivate {
  constructor(private readonly scope: ScopeService) {}

  canActivate(context: ExecutionContext): boolean {
    const { principal } = context.switchToHttp().getRequest<Request>();
    if (!principal) return false;
    this.scope.assertWithinScope(principal, 'EVENTS');
    return true;
  }
}
