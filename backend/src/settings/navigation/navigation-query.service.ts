import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { NavigationLocation } from '../../generated/prisma/enums.js';
import { PublicReadCache } from '../public-read-cache.js';
import type {
  AdminNavigationDto,
  AdminNavigationItemDto,
} from './dto/admin-navigation.dto.js';
import type { PublicNavigationDto } from './dto/public-navigation.dto.js';
import { buildPublicTree, type NavigationRow } from './navigation-tree.js';

/** Stable sibling order: display order, then creation, then id. */
export const NAVIGATION_ORDER = [
  { displayOrder: 'asc' },
  { createdAt: 'asc' },
  { id: 'asc' },
] as const;

/**
 * Reads of the navigation tree. The public read is cached per location until a write invalidates
 * it; the cached rows include hidden and permission-gated items, and each caller's tree is cut
 * from them, so one cache entry serves every visitor.
 */
@Injectable()
export class NavigationQueryService {
  private readonly caches = new Map(
    Object.values(NavigationLocation).map((location) => [
      location,
      new PublicReadCache(() => this.loadRows(location)),
    ]),
  );

  constructor(private readonly prisma: PrismaService) {}

  async publicTree(
    location: NavigationLocation,
    principal: Principal | undefined,
  ): Promise<PublicNavigationDto> {
    const rows = await this.cacheFor(location).get();
    const permissions = new Set(principal?.permissions ?? []);
    return { location, items: buildPublicTree(rows, permissions) };
  }

  invalidate(): void {
    for (const cache of this.caches.values()) cache.invalidate();
  }

  async adminTree(location: NavigationLocation): Promise<AdminNavigationDto> {
    const rows = await this.prisma.navigationItem.findMany({
      where: { location },
      orderBy: [...NAVIGATION_ORDER],
      select: {
        id: true,
        location: true,
        label: true,
        url: true,
        parentId: true,
        displayOrder: true,
        isVisible: true,
        requiredPermission: true,
        updatedAt: true,
      },
    });

    const toDto = (row: (typeof rows)[number]): AdminNavigationItemDto => ({
      id: row.id,
      location: row.location,
      label: row.label,
      url: row.url,
      displayOrder: row.displayOrder,
      isVisible: row.isVisible,
      requiredPermission: row.requiredPermission,
      updatedAt: row.updatedAt.toISOString(),
      children: [],
    });

    const topLevel = rows.filter((row) => row.parentId === null).map(toDto);
    const byId = new Map(topLevel.map((item) => [item.id, item]));
    for (const row of rows) {
      if (row.parentId !== null)
        byId.get(row.parentId)?.children.push(toDto(row));
    }
    return { location, items: topLevel };
  }

  private cacheFor(
    location: NavigationLocation,
  ): PublicReadCache<NavigationRow[]> {
    const cache = this.caches.get(location);
    if (!cache) throw new Error(`No navigation cache for ${location}.`);
    return cache;
  }

  private loadRows(location: NavigationLocation): Promise<NavigationRow[]> {
    return this.prisma.navigationItem.findMany({
      where: { location },
      orderBy: [...NAVIGATION_ORDER],
      select: {
        id: true,
        label: true,
        url: true,
        parentId: true,
        isVisible: true,
        requiredPermission: true,
      },
    });
  }
}
