import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/database/prisma.service.js';
import { chapterYear } from '../common/dates.js';

export interface EventRef {
  slug: string;
  title: string;
  startAt: Date;
}

export interface EventOption {
  id: string;
  title: string;
  year: number;
}

const OPTIONS = 20;

/** Events as other modules link to them: albums and history entries. */
@Injectable()
export class EventRefsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Those the public may see, by id. A draft or an archived event is left out. */
  async published(
    ids: readonly (string | null)[],
  ): Promise<Map<string, EventRef>> {
    const wanted = [...new Set(ids.filter((id) => id !== null))];
    if (wanted.length === 0) return new Map();
    const rows = await this.prisma.event.findMany({
      where: {
        id: { in: wanted },
        publishedAt: { not: null },
        deletedAt: null,
      },
      select: { id: true, slug: true, title: true, startAt: true },
    });
    return new Map(rows.map(({ id, ...event }) => [id, event]));
  }

  /** For a form: every event that is not archived, the latest first. */
  async options(search?: string): Promise<EventOption[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        deletedAt: null,
        ...(search && { title: { contains: search, mode: 'insensitive' } }),
      },
      select: { id: true, title: true, startAt: true },
      orderBy: [{ startAt: 'desc' }, { id: 'desc' }],
      take: OPTIONS,
    });
    return rows.map(toOption);
  }

  /** Null when it does not exist or was archived. */
  async option(id: string): Promise<EventOption | null> {
    const row = await this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, title: true, startAt: true },
    });
    return row && toOption(row);
  }

  /** For the impact numbers. */
  async countPublished(): Promise<{ all: number; workshops: number }> {
    const published = { publishedAt: { not: null }, deletedAt: null };
    const [all, workshops] = await Promise.all([
      this.prisma.event.count({ where: published }),
      this.prisma.event.count({
        where: { ...published, category: { slug: 'workshop' } },
      }),
    ]);
    return { all, workshops };
  }
}

const toOption = ({
  id,
  title,
  startAt,
}: {
  id: string;
  title: string;
  startAt: Date;
}): EventOption => ({ id, title, year: chapterYear(startAt) });
