/**
 * Example people, partners, events and texts for development (ADR 0022).
 *
 *   npm run demo:load      loads them, or loads them again with fresh dates
 *   npm run demo:remove    deletes exactly these rows; run it before production
 *
 * Whatever was added to a demo record by hand (a speaker, a sign-up) goes with it. The pictures are
 * in frontend/public/assets/demo.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { loadAbout, removeAbout } from './demo-about.js';
import { loadAchievements, removeAchievements } from './demo-achievements.js';
import { loadCertificates, removeCertificates } from './demo-certificates.js';
import {
  loadCommittee,
  loadParticipations,
  removeCommittee,
} from './demo-committee.js';
import { loadEvents, removeEvents } from './demo-events.js';
import { loadGallery, removeGallery } from './demo-gallery.js';
import { loadHistory, removeHistory } from './demo-history.js';
import type { Tx } from './demo-ids.js';
import { loadInbox, removeInbox } from './demo-inbox.js';
import { loadMembers, removeMembers } from './demo-members.js';
import { loadPartners, removePartners } from './demo-partners.js';
import { loadPosts, removePosts } from './demo-posts.js';
import {
  loadNotifications,
  removeNotifications,
} from './demo-notifications.js';
import { loadProjects, removeProjects } from './demo-projects.js';
import { loadSite, removeSite } from './demo-site.js';
import { loadRegistrations } from './demo-registrations.js';
import { loadPublications, removePublications } from './demo-publications.js';

async function remove(tx: Tx): Promise<void> {
  await removeHistory(tx);
  await removeCertificates(tx);
  await removePosts(tx);
  await removeProjects(tx);
  await removePublications(tx);
  await removeAchievements(tx);
  await removeCommittee(tx);
  await removeGallery(tx);
  await removeEvents(tx);
  await removeMembers(tx);
  await removePartners(tx);
  await removeInbox(tx);
  await removeNotifications(tx);
  await removeAbout(tx);
  await removeSite(tx);
}

async function load(tx: Tx): Promise<void> {
  await remove(tx);
  await loadSite(tx);
  await loadAbout(tx);
  await loadPartners(tx);
  await loadMembers(tx);
  await loadEvents(tx, new Date());
  await loadGallery(tx, new Date());
  await loadCommittee(tx, new Date());
  await loadParticipations(tx, new Date());
  await loadProjects(tx, new Date());
  await loadPublications(tx, new Date());
  await loadAchievements(tx, new Date());
  await loadPosts(tx, new Date());
  await loadCertificates(tx, new Date());
  await loadHistory(tx, new Date());
  await loadRegistrations(tx, new Date());
  await loadInbox(tx, new Date());
  await loadNotifications(tx, new Date());
}

async function main(): Promise<void> {
  const command = process.argv[2];
  const connectionString = process.env.DATABASE_URL;
  if (command !== 'load' && command !== 'remove') {
    throw new Error('Say "load" or "remove".');
  }
  if (!connectionString) throw new Error('DATABASE_URL is not set.');
  if (command === 'load' && process.env.NODE_ENV === 'production') {
    throw new Error('Demo data is for development only.');
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await prisma.$transaction(command === 'load' ? load : remove, {
      maxWait: 20_000,
      timeout: 120_000,
    });
    process.stdout.write(
      command === 'load' ? 'Demo data loaded.\n' : 'Demo data removed.\n',
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exit(1);
});
