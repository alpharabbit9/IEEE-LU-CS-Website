import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { HealthResponseDto } from './dto/health-response.dto.js';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthResponseDto> {
    const db = await this.pingDatabase();
    return {
      status: db === 'up' ? 'ok' : 'error',
      db,
      timestamp: new Date().toISOString(),
    };
  }

  private async pingDatabase(): Promise<HealthResponseDto['db']> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'up';
    } catch (error) {
      this.logger.warn(
        `Database ping failed: ${error instanceof Error ? error.name : 'unknown error'}`,
      );
      return 'down';
    }
  }
}
