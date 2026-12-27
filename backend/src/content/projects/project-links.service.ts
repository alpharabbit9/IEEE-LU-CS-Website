import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Tx } from '../../submissions/content-adapter.js';
import type { ProjectOptionDto } from './dto/project.dto.js';

const linkable = (memberId: string) => ({
  status: 'APPROVED',
  deletedAt: null,
  team: { some: { memberId } },
});

/** Which projects an achievement of a member can point to (ACH-02). */
@Injectable()
export class ProjectLinksService {
  constructor(private readonly prisma: PrismaService) {}

  options(memberId: string): Promise<ProjectOptionDto[]> {
    return this.prisma.project.findMany({
      where: linkable(memberId),
      select: { id: true, title: true },
      orderBy: [{ title: 'asc' }, { id: 'asc' }],
    });
  }

  async isLinkable(tx: Tx, memberId: string, id: string): Promise<boolean> {
    return (
      (await tx.project.count({ where: { ...linkable(memberId), id } })) > 0
    );
  }
}
