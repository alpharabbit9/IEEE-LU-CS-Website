import { Injectable } from '@nestjs/common';
import type { RecordOption, RecordRef } from '../../common/record-ref.js';
import { AchievementRefsService } from '../../content/achievements/achievement-refs.service.js';
import { ProjectRefsService } from '../../content/projects/project-refs.service.js';
import { PublicationRefsService } from '../../content/publications/publication-refs.service.js';
import { EventRefsService } from '../../events/event-refs.service.js';
import {
  type SessionRef,
  SessionRefsService,
} from '../../organization/sessions/session-refs.service.js';
import type { LinkKind } from './dto/history.dto.js';
import type { EntryRecord } from './entry-record.js';

export interface PublicLinks {
  records: Record<LinkKind, Map<string, RecordRef>>;
  sessions: SessionRef[];
}

/** Asks each module what it shows of the records the timeline points to. */
@Injectable()
export class HistoryLinksService {
  constructor(
    private readonly events: EventRefsService,
    private readonly projects: ProjectRefsService,
    private readonly achievements: AchievementRefsService,
    private readonly publications: PublicationRefsService,
    private readonly sessions: SessionRefsService,
  ) {}

  /** One question per kind, however many entries there are. */
  async public(entries: readonly EntryRecord[]): Promise<PublicLinks> {
    const [events, projects, achievements, publications, sessions] =
      await Promise.all([
        this.events.published(entries.map(({ eventId }) => eventId)),
        this.projects.published(entries.map(({ projectId }) => projectId)),
        this.achievements.published(
          entries.map(({ achievementId }) => achievementId),
        ),
        this.publications.published(
          entries.map(({ publicationId }) => publicationId),
        ),
        this.sessions.published(),
      ]);
    return {
      sessions,
      records: {
        EVENT: new Map(
          [...events].map(([id, { slug, title }]) => [
            id,
            { title, key: slug, member: null },
          ]),
        ),
        SESSION: new Map(
          sessions.map(({ id, name }) => [
            id,
            { title: name, key: name, member: null },
          ]),
        ),
        PROJECT: projects,
        ACHIEVEMENT: achievements,
        PUBLICATION: publications,
      },
    };
  }

  options(kind: LinkKind, search?: string): Promise<RecordOption[]> {
    switch (kind) {
      case 'EVENT':
        return this.events.options(search);
      case 'SESSION':
        return this.sessions.options(search);
      case 'PROJECT':
        return this.projects.options(search);
      case 'ACHIEVEMENT':
        return this.achievements.options(search);
      case 'PUBLICATION':
        return this.publications.options(search);
    }
  }

  /** Whether a form may offer it: what is not there any more cannot be linked anew. */
  async exists(kind: LinkKind, id: string): Promise<boolean> {
    switch (kind) {
      case 'EVENT':
        return (await this.events.option(id)) !== null;
      case 'SESSION':
        return (await this.sessions.options(undefined, id)).length > 0;
      case 'PROJECT':
        return (await this.projects.options(undefined, id)).length > 0;
      case 'ACHIEVEMENT':
        return (await this.achievements.options(undefined, id)).length > 0;
      case 'PUBLICATION':
        return (await this.publications.options(undefined, id)).length > 0;
    }
  }
}
