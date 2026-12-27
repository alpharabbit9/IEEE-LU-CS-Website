import { Injectable } from '@nestjs/common';
import { toDateText } from '../../common/dates.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { HistoryDto, HistoryYearDto } from './dto/history.dto.js';
import { linkedRecords, RECORD } from './entry-record.js';
import { HistoryLinksService } from './history-links.service.js';

/** The page shows the whole timeline; this only bounds the work if somebody imports thousands. */
const MAX_ENTRIES = 1000;

/** The timeline as visitors see it (HIS-01 to HIS-03). */
@Injectable()
export class PublicHistoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly links: HistoryLinksService,
  ) {}

  async timeline(): Promise<HistoryDto> {
    const entries = await this.prisma.historyEntry.findMany({
      where: { deletedAt: null },
      include: RECORD,
      orderBy: [
        { entryDate: 'asc' },
        { displayOrder: 'asc' },
        { createdAt: 'asc' },
        { id: 'asc' },
      ],
      take: MAX_ENTRIES,
    });
    const { records, sessions } = await this.links.public(entries);
    const years = new Map<number, HistoryYearDto>();
    const of = (year: number): HistoryYearDto => {
      const known = years.get(year) ?? { year, sessions: [], entries: [] };
      years.set(year, known);
      return known;
    };
    for (const { name, startYear } of sessions)
      of(startYear).sessions.push(name);
    for (const entry of entries) {
      of(entry.year).entries.push({
        id: entry.id,
        title: entry.title,
        description: entry.description,
        entryDate: toDateText(entry.entryDate)!,
        imageUrl: entry.imageUrl,
        links: linkedRecords(entry).flatMap(({ kind, id }) => {
          const record = records[kind].get(id);
          return record ? [{ kind, ...record }] : [];
        }),
      });
    }
    return { years: [...years.values()].sort((a, b) => a.year - b.year) };
  }
}
