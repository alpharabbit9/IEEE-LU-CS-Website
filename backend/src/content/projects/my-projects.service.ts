import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { StorageService } from '../../storage/storage.service.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import { SubmissionWorkflowService } from '../../submissions/submission-workflow.service.js';
import { ContributorsService } from '../people/contributors.service.js';
import type { ProjectInputDto } from './dto/project-input.dto.js';
import type { MyProjectDto } from './dto/project.dto.js';
import { toRecord } from './project-record.js';
import { ProjectWriter } from './project-writer.service.js';
import { ProjectAdapter } from './project.adapter.js';

export const MAX_COVER_BYTES = 6 * 1024 * 1024;

/** The projects a member handed in themselves (INN-01, SUB-03). */
@Injectable()
export class MyProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: ProjectAdapter,
    private readonly writer: ProjectWriter,
    private readonly people: ContributorsService,
    private readonly editing: ContentEditingService,
    private readonly workflow: SubmissionWorkflowService,
    private readonly storage: StorageService,
  ) {}

  async get(principal: Principal, id: string): Promise<MyProjectDto> {
    const submission = await this.editing.mine(principal, this.adapter, id);
    const row = await this.writer.load(this.prisma, id);
    return {
      ...toRecord(row, await this.people.names(row.team)),
      submissionId: submission.id,
      feedback: submission.feedback,
    };
  }

  async create(
    principal: Principal,
    dto: ProjectInputDto,
  ): Promise<MyProjectDto> {
    const id = await this.prisma.$transaction(async (tx) => {
      const created = await this.writer.create(tx, dto, principal.userId);
      await this.workflow.open(
        tx,
        this.adapter,
        created,
        principal.memberId,
        principal,
      );
      return created;
    });
    return this.get(principal, id);
  }

  async update(
    principal: Principal,
    id: string,
    dto: ProjectInputDto,
  ): Promise<MyProjectDto> {
    await this.editing.asAuthor(principal, this.adapter, id, async (tx) =>
      this.writer.save(tx, await this.writer.load(tx, id), dto, {
        newSlug: true,
      }),
    );
    return this.get(principal, id);
  }

  async discard(principal: Principal, id: string): Promise<void> {
    const cover = await this.editing.discard(
      principal,
      this.adapter,
      id,
      async (tx) => {
        const { coverUrl } = await this.writer.load(tx, id);
        await tx.project.update({
          where: { id },
          data: { deletedAt: new Date(), coverUrl: null },
        });
        return coverUrl;
      },
    );
    if (cover) await this.storage.deleteByUrl(cover);
  }

  async setCover(
    principal: Principal,
    id: string,
    file: Buffer | null,
  ): Promise<MyProjectDto> {
    await this.editing.replaceFile(principal, this.adapter, id, {
      upload:
        file &&
        (async () =>
          (await this.storage.uploadImage('projects', file, MAX_COVER_BYTES))
            .url),
      swap: async (tx, url) => {
        const { coverUrl } = await this.writer.load(tx, id);
        await tx.project.update({ where: { id }, data: { coverUrl: url } });
        return coverUrl;
      },
      remove: (url) => this.storage.deleteByUrl(url),
    });
    return this.get(principal, id);
  }
}
