import { Global, Module } from '@nestjs/common';
import { Clock } from '../clock.js';
import { PrismaService } from './prisma.service.js';

/** Prisma stays inside the backend; feature modules use their own services, never this directly. */
@Global()
@Module({
  providers: [PrismaService, Clock],
  exports: [PrismaService, Clock],
})
export class DatabaseModule {}
