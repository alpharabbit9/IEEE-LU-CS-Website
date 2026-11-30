import { Injectable } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../audit/audit-actions.js';
import { type AuditActor, AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { UnknownContentDomainException } from './access-control.errors.js';

export interface ContentDomainSummary {
  code: string;
  name: string;
  description: string | null;
}

export interface ReplaceScopesInput {
  userId: string;
  /** `content_domains.code` values; an empty list clears the scopes. */
  domainCodes: readonly string[];
  actor: AuditActor;
}

/**
 * `admin_scopes` and the `content_domains` they point at (ROLE-02). Access control owns both
 * tables. Whether a role may carry scopes is the caller's rule (`admin-role-rules.ts`).
 */
@Injectable()
export class AdminScopeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listDomains(): Promise<ContentDomainSummary[]> {
    return this.prisma.contentDomain.findMany({
      select: { code: true, name: true, description: true },
      orderBy: { name: 'asc' },
    });
  }

  /** 422 `UNKNOWN_CONTENT_DOMAIN` unless every code is seeded. Checked before any external call. */
  async assertKnownDomains(
    codes: readonly string[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    await this.domainIds(client, codes);
  }

  /** Domain codes per auth user id, sorted; users without scopes are absent from the map. */
  async scopesByUser(
    userIds: readonly string[],
    client: Prisma.TransactionClient = this.prisma,
  ): Promise<Map<string, string[]>> {
    const rows = await client.adminScope.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, domain: { select: { code: true } } },
      orderBy: { domain: { code: 'asc' } },
    });
    const byUser = new Map<string, string[]>();
    for (const { userId, domain } of rows) {
      byUser.set(userId, [...(byUser.get(userId) ?? []), domain.code]);
    }
    return byUser;
  }

  /**
   * Makes the user's scopes exactly `domainCodes`, inside the caller's transaction, with one
   * `UPDATE` audit row holding the sorted before and after sets. No change, no audit row.
   */
  async replace(
    tx: Prisma.TransactionClient,
    input: ReplaceScopesInput,
  ): Promise<void> {
    const after = [...new Set(input.domainCodes)].sort();
    const ids = await this.domainIds(tx, after);
    const before =
      (await this.scopesByUser([input.userId], tx)).get(input.userId) ?? [];
    if (sameCodes(before, after)) return;

    await tx.adminScope.deleteMany({ where: { userId: input.userId } });
    if (ids.length > 0) {
      await tx.adminScope.createMany({
        data: ids.map((domainId) => ({ userId: input.userId, domainId })),
      });
    }
    await this.audit.record(
      {
        actor: input.actor,
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.ADMIN_SCOPES,
        entityId: input.userId,
        before: { scopes: before },
        after: { scopes: after },
      },
      tx,
    );
  }

  private async domainIds(
    client: Prisma.TransactionClient,
    codes: readonly string[],
  ): Promise<string[]> {
    if (codes.length === 0) return [];
    const domains = await client.contentDomain.findMany({
      where: { code: { in: [...codes] } },
      select: { id: true, code: true },
    });
    const known = new Set(domains.map(({ code }) => code));
    const unknown = codes.filter((code) => !known.has(code));
    if (unknown.length > 0) throw new UnknownContentDomainException(unknown);
    return domains.map(({ id }) => id);
  }
}

function sameCodes(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((code, index) => code === b[index]);
}
