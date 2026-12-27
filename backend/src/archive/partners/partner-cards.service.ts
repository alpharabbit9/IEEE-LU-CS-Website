import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { PartnerType } from '../../generated/prisma/enums.js';

export interface PartnerCard {
  id: string;
  slug: string;
  name: string;
  type: PartnerType;
  logoUrl: string | null;
  website: string | null;
}

const CARD_SELECT = {
  id: true,
  slug: true,
  name: true,
  type: true,
  logoUrl: true,
  website: true,
} as const;

/** Partners as other modules show them (SPO-02). Past partners count, removed ones do not. */
@Injectable()
export class PartnerCardsService {
  constructor(private readonly prisma: PrismaService) {}

  byIds(ids: readonly string[]): Promise<PartnerCard[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.prisma.partner.findMany({
      where: { id: { in: [...ids] }, deletedAt: null },
      select: CARD_SELECT,
      orderBy: { name: 'asc' },
    });
  }

  /** Everything an event can be linked to. */
  all(): Promise<PartnerCard[]> {
    return this.prisma.partner.findMany({
      where: { deletedAt: null },
      select: CARD_SELECT,
      orderBy: { name: 'asc' },
    });
  }
}
