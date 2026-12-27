import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { PrismaService } from '../../common/database/prisma.service.js';
import { ContentEditingService } from '../../submissions/content-editing.service.js';
import type { PostInputDto } from './dto/post-input.dto.js';
import type { PostRecordDto } from './dto/post.dto.js';
import { toRecord, toSnapshot } from './post-record.js';
import { PostWriter } from './post-writer.service.js';
import { PostAdapter } from './post.adapter.js';

/** The reviewer's side: read, and correct before or after publishing (SUB-05). */
@Injectable()
export class AdminPostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapter: PostAdapter,
    private readonly writer: PostWriter,
    private readonly editing: ContentEditingService,
  ) {}

  async get(principal: Principal, id: string): Promise<PostRecordDto> {
    await this.editing.assertReviewable(principal, this.adapter, id);
    return toRecord(await this.writer.load(this.prisma, id), this.writer.clean);
  }

  /** The address stays: the post may be public, and links to it must keep working (IA-01). */
  update(
    principal: Principal,
    id: string,
    dto: PostInputDto,
  ): Promise<PostRecordDto> {
    this.writer.assertReadable(dto.body);
    return this.editing.asReviewer(principal, this.adapter, id, async (tx) => {
      const before = await this.writer.load(tx, id);
      const row = await this.writer.save(tx, id, dto);
      return {
        result: toRecord(row, this.writer.clean),
        before: toSnapshot(before),
        after: toSnapshot(row),
        subject: row.title,
      };
    });
  }
}
