import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSION_KEY = 'accessControl:requiredPermission';

/**
 * Declares the granular `resource.action` permission a route needs, for example
 * `@RequirePermission('event.publish')`. `PermissionsGuard` enforces it server-side (ROLE-01).
 */
export const RequirePermission = (
  permission: string,
): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRED_PERMISSION_KEY, permission);
