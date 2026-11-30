/**
 * Loads the club roster into `members` (ADR 0006 §2).
 *
 *   npm run build && npm run roster:import -- ieee_members.json
 *
 * Each entry becomes an ACTIVE member that carries its IEEE ID and has no account yet; the member
 * links an account to it by signing up. Re-running changes nothing for IEEE IDs already present, so
 * an updated roster file can simply be imported again. The file holds real names and IEEE IDs and is
 * git-ignored: keep it out of the repository.
 */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { NestFactory } from '@nestjs/core';
import { AuditSystemSource } from '../audit/audit-actions.js';
import type { AuditActor } from '../audit/audit.service.js';
import { PrismaService } from '../common/database/prisma.service.js';
import { MembersService } from '../members/members.service.js';
import { normalizeIeeeId } from '../members/roster-identity.js';

const DEFAULT_ROSTER_FILE = 'ieee_members.json';

const ROSTER_IMPORT_ACTOR: AuditActor = {
  system: AuditSystemSource.ROSTER_IMPORT,
};

/** Roster `membershipStatus` values the import understands. Anything else stops the import. */
const STATUS_BY_ROSTER_VALUE: Readonly<Record<string, string>> = {
  member: 'ACTIVE',
};

const IEEE_ID_PATTERN = /^[a-z0-9-]{1,32}$/;

export interface RosterEntry {
  fullName: string;
  ieeeId: string;
  membershipStatusCode: string;
}

export interface RosterImportDependencies {
  prisma: PrismaService;
  members: MembersService;
}

export interface RosterImportResult {
  created: number;
  alreadyPresent: number;
}

/**
 * Validates the whole file before anything is written, so a bad entry never leaves a half-imported
 * roster. Problems are reported by entry number and IEEE ID, never by name.
 */
export function parseRoster(raw: unknown): RosterEntry[] {
  if (!Array.isArray(raw)) {
    throw new Error('The roster file must contain a JSON array of entries.');
  }

  const problems: string[] = [];
  const seen = new Set<string>();
  const entries: RosterEntry[] = [];

  raw.forEach((item: unknown, index) => {
    const position = `entry ${index + 1}`;
    if (typeof item !== 'object' || item === null) {
      problems.push(`${position}: not an object`);
      return;
    }
    const { name, ieeeId, membershipStatus } = item as Record<string, unknown>;
    const fullName =
      typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
    const id =
      typeof ieeeId === 'string' || typeof ieeeId === 'number'
        ? normalizeIeeeId(String(ieeeId))
        : '';
    const statusCode =
      typeof membershipStatus === 'string'
        ? STATUS_BY_ROSTER_VALUE[membershipStatus.trim().toLowerCase()]
        : undefined;

    if (!fullName) problems.push(`${position}: "name" is missing`);
    if (!IEEE_ID_PATTERN.test(id)) {
      problems.push(
        `${position}: "ieeeId" must be 1–32 letters, digits or hyphens`,
      );
    } else if (seen.has(id)) {
      problems.push(`${position}: IEEE ID ${id} appears more than once`);
    }
    if (!statusCode) {
      problems.push(
        `${position}: unknown "membershipStatus" (known: ${Object.keys(STATUS_BY_ROSTER_VALUE).join(', ')})`,
      );
    }

    seen.add(id);
    if (fullName && IEEE_ID_PATTERN.test(id) && statusCode) {
      entries.push({ fullName, ieeeId: id, membershipStatusCode: statusCode });
    }
  });

  if (problems.length > 0) {
    throw new Error(
      `The roster file is invalid; nothing was imported:\n${problems.map((line) => `  - ${line}`).join('\n')}`,
    );
  }
  return entries;
}

/**
 * Creates the members that are not there yet, through `MembersService` so slugs and audit rows
 * follow the application's own path. Soft-deleted members count as present: their IEEE ID stays
 * reserved by the unique index, and restoring them is an admin decision.
 */
export async function importRoster(
  { prisma, members }: RosterImportDependencies,
  entries: readonly RosterEntry[],
): Promise<RosterImportResult> {
  let created = 0;
  let alreadyPresent = 0;

  for (const entry of entries) {
    const existing = await prisma.member.findFirst({
      where: { ieeeId: { equals: entry.ieeeId, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      alreadyPresent++;
      continue;
    }
    await members.createMember({
      fullName: entry.fullName,
      membershipStatusCode: entry.membershipStatusCode,
      ieeeId: entry.ieeeId,
      actor: ROSTER_IMPORT_ACTOR,
    });
    created++;
  }

  return { created, alreadyPresent };
}

async function main(): Promise<void> {
  const file = process.argv[2] ?? DEFAULT_ROSTER_FILE;
  const entries = parseRoster(JSON.parse(await readFile(file, 'utf8')));

  // Loaded here rather than at the top, so importing this module (as the integration test does)
  // neither validates the environment nor pulls in the whole application.
  const { AppModule } = await import('../app.module.js');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const result = await importRoster(
      { prisma: app.get(PrismaService), members: app.get(MembersService) },
      entries,
    );
    process.stdout.write(
      `Roster import: ${result.created} member(s) created, ${result.alreadyPresent} already present.\n`,
    );
  } finally {
    await app.close();
  }
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    process.exit(1);
  });
}
