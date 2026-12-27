import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ScopeService } from '../../access-control/scope.service.js';

/** Holds a Department Admin to the GALLERY section (ROLE-02), after the permission check. */
@Injectable()
export class GalleryScopeGuard implements CanActivate {
  constructor(private readonly scope: ScopeService) {}

  canActivate(context: ExecutionContext): boolean {
    const { principal } = context.switchToHttp().getRequest<Request>();
    if (!principal) return false;
    this.scope.assertWithinScope(principal, 'GALLERY');
    return true;
  }
}
