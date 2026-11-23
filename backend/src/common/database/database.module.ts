import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

/** Prisma stays inside the backend; feature modules use their own services, never this directly. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
