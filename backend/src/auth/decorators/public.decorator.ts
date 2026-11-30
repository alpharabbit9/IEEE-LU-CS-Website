import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'auth:isPublic';

/**
 * Opts a route out of the global `JwtAuthGuard`. Authentication is the default; a route is public
 * only when it says so here.
 */
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_KEY, true);

export const IDENTIFY_IF_SIGNED_IN_KEY = 'auth:identifyIfSignedIn';

/**
 * For a `@Public()` route whose answer depends on who asks (ADM-04: navigation items gated by a
 * permission). A valid bearer token attaches the principal; a missing, invalid or expired token, or
 * an unreachable identity provider, leaves the caller anonymous instead of failing, so the
 * response can only ever show less, never more.
 */
export const IdentifyIfSignedIn = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IDENTIFY_IF_SIGNED_IN_KEY, true);
