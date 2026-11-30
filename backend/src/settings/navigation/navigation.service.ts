import { Injectable, NotFoundException } from '@nestjs/common';
import { PermissionCatalogService } from '../../access-control/permission-catalog.service.js';
import { AuditAction, AuditEntityType } from '../../audit/audit-actions.js';
import { AuditService } from '../../audit/audit.service.js';
import type { Principal } from '../../auth/principal.js';
import {
  MULTI_STEP_TRANSACTION_TIMEOUT_MS,
  PrismaService,
} from '../../common/database/prisma.service.js';
import type {
  NavigationLocation,
  Prisma,
} from '../../generated/prisma/client.js';
import type { AdminNavigationDto } from './dto/admin-navigation.dto.js';
import type {
  CreateNavigationItemDto,
  ReorderNavigationDto,
  UpdateNavigationItemDto,
} from './dto/navigation-input.dto.js';
import {
  NAVIGATION_ORDER,
  NavigationQueryService,
} from './navigation-query.service.js';
import {
  NavigationCycleException,
  NavigationDepthExceededException,
  NavigationItemHasChildrenException,
  NavigationOrderMismatchException,
  NavigationParentInvalidException,
  NavigationUrlRequiredException,
  UnknownPermissionException,
} from './navigation.errors.js';

type Tx = Prisma.TransactionClient;

const ITEM_SELECT = {
  id: true,
  location: true,
  label: true,
  url: true,
  parentId: true,
  isVisible: true,
  requiredPermission: true,
} as const;

type ItemRow = Prisma.NavigationItemGetPayload<{ select: typeof ITEM_SELECT }>;

/**
 * Navigation writes (ADM-07, FOOT-01): at most two levels, no cycles, links checked by the DTO,
 * every change audited in the same transaction. Rows involved are locked first (in id order, to
 * avoid deadlocks) so two concurrent moves cannot together build a third level.
 */
@Injectable()
export class NavigationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly permissions: PermissionCatalogService,
    private readonly query: NavigationQueryService,
  ) {}

  async create(
    principal: Principal,
    dto: CreateNavigationItemDto,
  ): Promise<AdminNavigationDto> {
    await this.assertKnownPermission(dto.requiredPermission);
    const parentId = dto.parentId ?? null;
    const url = dto.url ?? null;

    await this.write(async (tx) => {
      let parent: ItemRow | null = null;
      if (parentId !== null) {
        await lockRows(tx, [parentId]);
        parent = await this.parentFor(tx, parentId, dto.location);
        if (url === null) throw new NavigationUrlRequiredException();
      }

      const created = await tx.navigationItem.create({
        data: {
          location: dto.location,
          label: dto.label,
          url,
          parentId,
          isVisible: dto.isVisible ?? true,
          requiredPermission: dto.requiredPermission ?? null,
          displayOrder: await nextOrder(tx, dto.location, parentId),
        },
        select: ITEM_SELECT,
      });
      await this.record(tx, principal, AuditAction.CREATE, created.id, {
        after: snapshot(created, parent),
      });
    });
    return this.query.adminTree(dto.location);
  }

  async update(
    principal: Principal,
    id: string,
    dto: UpdateNavigationItemDto,
  ): Promise<AdminNavigationDto> {
    await this.assertKnownPermission(dto.requiredPermission);

    const location = await this.write(async (tx) => {
      if (dto.parentId === id) throw new NavigationCycleException();
      // Lock before reading, so the item's current parent cannot change underneath this update.
      await lockRows(tx, dto.parentId ? [id, dto.parentId] : [id]);
      const item = await this.findItem(tx, id);
      const parentId =
        dto.parentId === undefined ? item.parentId : dto.parentId;
      const moving = parentId !== item.parentId;

      let parent: ItemRow | null = null;
      if (parentId !== null && moving) {
        parent = await this.parentFor(tx, parentId, item.location);
        if (await hasChildren(tx, id)) {
          throw new NavigationDepthExceededException();
        }
      } else if (parentId !== null) {
        parent = await this.findItem(tx, parentId);
      }

      const url = dto.url === undefined ? item.url : dto.url;
      if (parentId !== null && url === null) {
        throw new NavigationUrlRequiredException();
      }

      const updated = await tx.navigationItem.update({
        where: { id },
        data: {
          label: dto.label,
          url,
          parentId,
          isVisible: dto.isVisible,
          requiredPermission: dto.requiredPermission,
          ...(moving && {
            displayOrder: await nextOrder(tx, item.location, parentId),
          }),
        },
        select: ITEM_SELECT,
      });

      const previousParent = moving
        ? item.parentId === null
          ? null
          : await this.findItem(tx, item.parentId)
        : parent;
      await this.record(tx, principal, AuditAction.UPDATE, id, {
        before: snapshot(item, previousParent),
        after: snapshot(updated, parent),
      });
      return item.location;
    });
    return this.query.adminTree(location);
  }

  /** Deletes an item without children. Hiding (`isVisible: false`) keeps it for later. */
  async remove(principal: Principal, id: string): Promise<AdminNavigationDto> {
    const location = await this.write(async (tx) => {
      await lockRows(tx, [id]);
      const item = await this.findItem(tx, id);
      if (await hasChildren(tx, id))
        throw new NavigationItemHasChildrenException();

      const parent =
        item.parentId === null ? null : await this.findItem(tx, item.parentId);
      await tx.navigationItem.delete({ where: { id } });
      await this.record(tx, principal, AuditAction.DELETE, id, {
        before: snapshot(item, parent),
      });
      return item.location;
    });
    return this.query.adminTree(location);
  }

  async reorder(
    principal: Principal,
    dto: ReorderNavigationDto,
  ): Promise<AdminNavigationDto> {
    const parentId = dto.parentId ?? null;

    await this.write(async (tx) => {
      const siblingIds = (
        await tx.navigationItem.findMany({
          where: { location: dto.location, parentId },
          select: { id: true },
        })
      ).map((row) => row.id);
      await lockRows(
        tx,
        parentId === null ? siblingIds : [parentId, ...siblingIds],
      );

      const siblings = await tx.navigationItem.findMany({
        where: { location: dto.location, parentId },
        orderBy: [...NAVIGATION_ORDER],
        select: { id: true, label: true },
      });
      const current = new Set(siblings.map((row) => row.id));
      if (
        siblings.length !== dto.orderedIds.length ||
        !dto.orderedIds.every((itemId) => current.has(itemId))
      ) {
        throw new NavigationOrderMismatchException();
      }

      const labelOf = new Map(siblings.map((row) => [row.id, row.label]));
      for (const [index, itemId] of dto.orderedIds.entries()) {
        await tx.navigationItem.update({
          where: { id: itemId },
          data: { displayOrder: index },
        });
      }
      await this.audit.record(
        {
          actor: { userId: principal.userId },
          action: AuditAction.UPDATE,
          entityType: AuditEntityType.NAVIGATION_ORDER,
          entityId:
            parentId === null ? dto.location : `${dto.location}/${parentId}`,
          before: { order: siblings.map((row) => row.label) },
          after: {
            order: dto.orderedIds.map((itemId) => labelOf.get(itemId) ?? ''),
          },
        },
        tx,
      );
    });
    return this.query.adminTree(dto.location);
  }

  /** Runs a write transaction, then drops the cached public trees. */
  private async write<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    const result = await this.prisma.$transaction(work, {
      timeout: MULTI_STEP_TRANSACTION_TIMEOUT_MS,
    });
    this.query.invalidate();
    return result;
  }

  private async findItem(tx: Tx, id: string): Promise<ItemRow> {
    const item = await tx.navigationItem.findUnique({
      where: { id },
      select: ITEM_SELECT,
    });
    if (!item) throw new NotFoundException('Navigation item not found.');
    return item;
  }

  /** The parent must exist, be in the same menu and itself be top-level. */
  private async parentFor(
    tx: Tx,
    parentId: string,
    location: NavigationLocation,
  ): Promise<ItemRow> {
    const parent = await tx.navigationItem.findUnique({
      where: { id: parentId },
      select: ITEM_SELECT,
    });
    if (!parent || parent.location !== location) {
      throw new NavigationParentInvalidException();
    }
    if (parent.parentId !== null) throw new NavigationDepthExceededException();
    return parent;
  }

  private async assertKnownPermission(code: string | null | undefined) {
    if (code && !(await this.permissions.exists(code))) {
      throw new UnknownPermissionException(code);
    }
  }

  private record(
    tx: Tx,
    principal: Principal,
    action: AuditAction,
    id: string,
    change: { before?: Prisma.InputJsonObject; after?: Prisma.InputJsonObject },
  ): Promise<void> {
    return this.audit.record(
      {
        actor: { userId: principal.userId },
        action,
        entityType: AuditEntityType.NAVIGATION_ITEM,
        entityId: id,
        ...change,
      },
      tx,
    );
  }
}

/** Readable audit payload: the parent by label, never by id (ADM-01). */
function snapshot(
  item: ItemRow,
  parent: ItemRow | null,
): Prisma.InputJsonObject {
  return {
    location: item.location,
    label: item.label,
    url: item.url,
    parent: parent?.label ?? null,
    isVisible: item.isVisible,
    requiredPermission: item.requiredPermission,
  };
}

async function lockRows(tx: Tx, ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  const sorted = [...new Set(ids)].sort();
  await tx.$queryRaw`
    SELECT id FROM navigation_items
    WHERE id = ANY(${sorted}::uuid[])
    ORDER BY id
    FOR UPDATE
  `;
}

async function hasChildren(tx: Tx, id: string): Promise<boolean> {
  return (await tx.navigationItem.count({ where: { parentId: id } })) > 0;
}

async function nextOrder(
  tx: Tx,
  location: NavigationLocation,
  parentId: string | null,
): Promise<number> {
  const { _max } = await tx.navigationItem.aggregate({
    where: { location, parentId },
    _max: { displayOrder: true },
  });
  return _max.displayOrder === null ? 0 : _max.displayOrder + 1;
}
