import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { freeSlug } from '../../common/text/slug.js';
import { StorageService } from '../../storage/storage.service.js';
import type { Tx } from '../../submissions/content-adapter.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import { SubmissionWorkflowService } from '../../submissions/submission-workflow.service.js';
import type { PostInputDto } from './dto/post-input.dto.js';
import type { MyPostDto } from './dto/post.dto.js';
import { toRecord } from './post-record.js';
import { PostWriter } from './post-writer.service.js';
import { PostAdapter } from './post.adapter.js';

export const MAX_POST_IMAGE_BYTES = 6 * 1024 * 1024;

/** The author's own posts (POST-01..03, SUB-03). */
@Injectable()
export class MyPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: PostAdapter,
    private readonly writer: PostWriter,
    private readonly editing: ContentEditingService,
    private readonly workflow: SubmissionWorkflowService,
    private readonly storage: StorageService,
  ) {}

  async get(principal: Principal, id: string): Promise<MyPostDto> {
    const submission = await this.editing.mine(principal, this.adapter, id);
    const row = await this.writer.load(this.prisma, id);
    return {
      ...toRecord(row, this.writer.clean),
      submissionId: submission.id,
      feedback: submission.feedback,
    };
  }

  async create(principal: Principal, dto: PostInputDto): Promise<MyPostDto> {
    const id = await this.prisma.$transaction(async (tx) => {
      const row = await tx.post.create({
        data: {
          ...(await this.writer.columns(tx, dto)),
          slug: await slugFor(tx, dto.title),
          authorMemberId: principal.memberId,
          status: 'DRAFT',
        },
      });
      await this.writer.setTags(tx, row.id, dto.tags);
      await this.workflow.open(
        tx,
        this.adapter,
        row.id,
        principal.memberId,
        principal,
      );
      return row.id;
    });
    return this.get(principal, id);
  }

  /** The address follows the title: nobody but its author has seen this post yet. */
  async update(
    principal: Principal,
    id: string,
    dto: PostInputDto,
  ): Promise<MyPostDto> {
    await this.editing.asAuthor(principal, this.adapter, id, async (tx) => {
      const { title } = await this.writer.load(tx, id);
      await this.writer.save(tx, id, dto, {
        ...(title !== dto.title && { slug: await slugFor(tx, dto.title, id) }),
      });
    });
    return this.get(principal, id);
  }

  async discard(principal: Principal, id: string): Promise<void> {
    const cover = await this.editing.discard(
      principal,
      this.adapter,
      id,
      async (tx) => {
        const { coverUrl } = await this.writer.load(tx, id);
        await tx.post.update({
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
  ): Promise<MyPostDto> {
    await this.editing.replaceFile(principal, this.adapter, id, {
      upload: file && (() => this.uploadImage(file)),
      swap: async (tx, url) => {
        const { coverUrl } = await this.writer.load(tx, id);
        await tx.post.update({ where: { id }, data: { coverUrl: url } });
        return coverUrl;
      },
      remove: (url) => this.storage.deleteByUrl(url),
    });
    return this.get(principal, id);
  }

  /** A picture for the text. It belongs to no post until a body that shows it is saved. */
  async uploadImage(file: Buffer): Promise<string> {
    const { url } = await this.storage.uploadImage(
      'posts',
      file,
      MAX_POST_IMAGE_BYTES,
    );
    return url;
  }
}

const slugFor = (tx: Tx, title: string, ownId?: string): Promise<string> =>
  freeSlug(title, 'post', async (slug) => {
    const found = await tx.post.findUnique({
      where: { slug },
      select: { id: true },
    });
    return found !== null && found.id !== ownId;
  });
