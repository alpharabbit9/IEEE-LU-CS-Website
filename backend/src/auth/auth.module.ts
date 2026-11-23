import { Module } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { JwtVerifierService } from './jwt-verifier.service.js';
import { MeSessionController } from './me-session.controller.js';
import { PrincipalService } from './principal.service.js';

/**
 * Authentication: verify the Supabase token, resolve the principal from PostgreSQL, expose it.
 * `JwtAuthGuard` is exported rather than registered here, so `AppModule` can fix the order of the
 * global guards explicitly (throttle → authenticate → authorize).
 */
@Module({
  controllers: [MeSessionController],
  providers: [JwtVerifierService, PrincipalService, JwtAuthGuard],
  exports: [JwtAuthGuard, PrincipalService],
})
export class AuthModule {}
