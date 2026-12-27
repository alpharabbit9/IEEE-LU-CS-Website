import { Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import { chapterToday, fromDateText, toDateText } from '../../common/dates.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { freeSlug } from '../../common/text/slug.js';
import type { Tx } from '../../submissions/content-adapter.js';
import { ContributorsService } from '../people/contributors.service.js';
import { TagsService } from '../tags/tags.service.js';
import type { ProjectInputDto } from './dto/project-input.dto.js';
import { FULL_PROJECT, type ProjectRow } from './project-record.js';

export const projectNotFound = () =>
  new NotFoundException('This project does not exist.');

/** How a project is written down, whoever does it: author or reviewer. */
@Injectable()
export class ProjectWriter {
  constructor(
    private readonly tags: TagsService,
    private readonly people: ContributorsService,
    private readonly clock: Clock,
  ) {}

  async load(tx: Tx, id: string): Promise<ProjectRow> {
    const row = await tx.project.findFirst({
      where: { id, deletedAt: null },
      include: FULL_PROJECT,
    });
    if (!row) throw projectNotFound();
    return row;
  }

  /** A retired category stays valid on the project that already has it. */
  async create(
    tx: Tx,
    dto: ProjectInputDto,
    createdBy: string,
  ): Promise<string> {
    const { id } = await tx.project.create({
      data: {
        ...(await this.columns(tx, dto)),
        slug: await this.slugFor(tx, dto.title),
        status: 'DRAFT',
        createdBy,
      },
    });
    await this.setLists(tx, id, dto);
    return id;
  }

  /** `slug` only while nobody but the author has seen the project (IA-01). */
  async save(
    tx: Tx,
    before: ProjectRow,
    dto: ProjectInputDto,
    { newSlug = false } = {},
  ): Promise<ProjectRow> {
    const { id } = before;
    await tx.project.update({
      where: { id },
      data: {
        ...(await this.columns(tx, dto, before.categoryId)),
        ...(newSlug &&
          before.title !== dto.title && {
            slug: await this.slugFor(tx, dto.title, id),
          }),
      },
    });
    await this.setLists(
      tx,
      id,
      dto,
      before.team.map(({ memberId }) => memberId),
    );
    return this.load(tx, id);
  }

  private async columns(tx: Tx, dto: ProjectInputDto, keptCategory?: string) {
    if (
      dto.categoryId !== keptCategory &&
      (await tx.projectCategory.count({
        where: { id: dto.categoryId, isActive: true },
      })) === 0
    ) {
      throw invalidField('categoryId', 'Choose a category.');
    }
    const today = toDateText(chapterToday(this.clock.now()))!;
    for (const field of ['startedAt', 'completedAt'] as const) {
      if ((dto[field] ?? '') > today) {
        throw invalidField(field, 'This date is in the future.');
      }
    }
    if (dto.startedAt && dto.completedAt && dto.completedAt < dto.startedAt) {
      throw invalidField('completedAt', 'It ends before it starts.');
    }
    return {
      title: dto.title,
      summary: dto.summary,
      description: dto.description ?? null,
      categoryId: dto.categoryId,
      repoUrl: dto.repoUrl ?? null,
      demoUrl: dto.demoUrl ?? null,
      startedAt: dto.startedAt ? fromDateText(dto.startedAt) : null,
      completedAt: dto.completedAt ? fromDateText(dto.completedAt) : null,
    };
  }

  private async setLists(
    tx: Tx,
    projectId: string,
    dto: ProjectInputDto,
    keptMembers: (string | null)[] = [],
  ): Promise<void> {
    const team = await this.people.checked('team', dto.team, keptMembers);
    await tx.projectMember.deleteMany({ where: { projectId } });
    await tx.projectMember.createMany({
      data: team.map(({ memberId, externalName, role }, index) => ({
        projectId,
        memberId,
        externalName,
        role: role ?? null,
        displayOrder: index,
      })),
    });
    const tagIds = await this.tags.ids(tx, dto.techStack);
    await tx.projectTag.deleteMany({ where: { projectId } });
    await tx.projectTag.createMany({
      data: tagIds.map((tagId) => ({ projectId, tagId })),
    });
  }

  private slugFor(tx: Tx, title: string, ownId?: string): Promise<string> {
    return freeSlug(title, 'project', async (slug) => {
      const found = await tx.project.findUnique({
        where: { slug },
        select: { id: true },
      });
      return found !== null && found.id !== ownId;
    });
  }
}
