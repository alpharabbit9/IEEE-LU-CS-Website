import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { NotificationListDto } from './notification.dto.js';

/** How far back the bell reaches. Older ones stay in the table. */
const LATEST = 30;

export interface NewNotification {
  type: string;
  title: string;
  message: string;
  /** Ids only, never personal data. */
  data: Record<string, string>;
}

/** Messages inside the website (SUB-04, Architecture §44). Email is a separate, best-effort step. */
@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  /** Part of the caller's transaction, so nobody hears of a change that did not happen. */
  async add(
    tx: Prisma.TransactionClient,
    userIds: readonly string[],
    notification: NewNotification,
  ): Promise<void> {
    if (userIds.length === 0) return;
    await tx.notification.createMany({
      data: userIds.map((userId) => ({ userId, ...notification })),
    });
  }

  async latest(userId: string): Promise<NotificationListDto> {
    const [rows, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: LATEST,
      }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return {
      unreadCount,
      items: rows.map((row) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        message: row.message,
        data: row.data as Record<string, string>,
        isRead: row.readAt !== null,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  /** One, or all of them. Someone else's id changes nothing and says nothing. */
  async markRead(userId: string, id?: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null, ...(id && { id }) },
      data: { readAt: new Date() },
    });
  }
}
