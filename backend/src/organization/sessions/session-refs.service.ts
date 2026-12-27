import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { MAX_OPTIONS, type RecordOption } from '../../common/record-ref.js';

export interface SessionRef {
  id: string;
  /** Also its address. */
  name: string;
  startYear: number;
}

/** Committee years as the history timeline shows them. */
@Injectable()
export class SessionRefsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Those with a page to go to, as `CommitteeService` lists them. The earliest first. */
  published(): Promise<SessionRef[]> {
    return this.prisma.session.findMany({
      where: { OR: [{ positions: { some: {} } }, { isCurrent: true }] },
      select: { id: true, name: true, startYear: true },
      orderBy: { startDate: 'asc' },
    });
  }

  /** @param id only this one, when given. */
  async options(search?: string, id?: string): Promise<RecordOption[]> {
    const rows = await this.prisma.session.findMany({
      where: { id, ...(search && { name: { contains: search } }) },
      select: { id: true, name: true, startYear: true },
      orderBy: { startDate: 'desc' },
      take: MAX_OPTIONS,
    });
    return rows.map((row) => ({
      id: row.id,
      title: row.name,
      year: row.startYear,
    }));
  }
}
