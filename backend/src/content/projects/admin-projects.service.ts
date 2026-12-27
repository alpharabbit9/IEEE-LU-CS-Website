import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import { ContributorsService } from '../people/contributors.service.js';
import type { ProjectInputDto } from './dto/project-input.dto.js';
import type { ProjectRecordDto } from './dto/project.dto.js';
import { toRecord, toSnapshot } from './project-record.js';
import { ProjectWriter } from './project-writer.service.js';
import { ProjectAdapter } from './project.adapter.js';

/** The reviewer's side: read, and correct before or after publishing (SUB-05). */
@Injectable()
export class AdminProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: ProjectAdapter,
    private readonly writer: ProjectWriter,
    private readonly people: ContributorsService,
    private readonly editing: ContentEditingService,
  ) {}

  async get(principal: Principal, id: string): Promise<ProjectRecordDto> {
    await this.editing.assertReviewable(principal, this.adapter, id);
    const row = await this.writer.load(this.prisma, id);
    return toRecord(row, await this.people.names(row.team));
  }

  update(
    principal: Principal,
    id: string,
    dto: ProjectInputDto,
  ): Promise<ProjectRecordDto> {
    return this.editing.asReviewer(principal, this.adapter, id, async (tx) => {
      const before = await this.writer.load(tx, id);
      const row = await this.writer.save(tx, before, dto);
      const names = await this.people.names(row.team);
      return {
        result: toRecord(row, names),
        before: toSnapshot(before, await this.people.names(before.team)),
        after: toSnapshot(row, names),
        subject: row.title,
      };
    });
  }
}
