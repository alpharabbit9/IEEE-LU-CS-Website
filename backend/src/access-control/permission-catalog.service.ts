import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';

/** Read access to the seeded `permissions` codes for modules that reference one by code. */
@Injectable()
export class PermissionCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async exists(code: string): Promise<boolean> {
    const found = await this.prisma.permission.findUnique({
      where: { code },
      select: { id: true },
    });
    return found !== null;
  }
}
