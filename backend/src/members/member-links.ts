import type { Prisma } from '../generated/prisma/client.js';
import type { MemberLinkDto } from './dto/member-link.dto.js';

export const LINKS_SELECT = {
  select: { type: true, url: true },
  orderBy: { displayOrder: 'asc' },
} satisfies Prisma.Member$linksArgs;

/** The list is edited as a whole, so it is replaced as a whole. */
export async function replaceLinks(
  tx: Prisma.TransactionClient,
  memberId: string,
  links: readonly MemberLinkDto[],
): Promise<void> {
  await tx.memberLink.deleteMany({ where: { memberId } });
  await tx.memberLink.createMany({
    data: links.map(({ type, url }, displayOrder) => ({
      memberId,
      type,
      url,
      displayOrder,
    })),
  });
}
