import { Injectable, NotFoundException } from '@nestjs/common';
import { invalidField } from '../../common/errors/app-exceptions.js';
import {
  excerptOf,
  isEmptyArticle,
  readingTimeMinutes,
  sanitizeArticle,
} from '../../common/rich-text/article.js';
import { StorageService } from '../../storage/storage.service.js';
import type { Tx } from '../../submissions/content-adapter.js';
import { TagsService } from '../tags/tags.service.js';
import type { PostInputDto } from './dto/post-input.dto.js';
import { type PostRow, WITH_TYPE_AND_TAGS } from './post-record.js';

export const postNotFound = () =>
  new NotFoundException('This post does not exist.');

/** How a post is written down, whoever does it: author or reviewer. */
@Injectable()
export class PostWriter {
  constructor(
    private readonly tags: TagsService,
    private readonly storage: StorageService,
  ) {}

  clean = (html: string): string =>
    sanitizeArticle(html, this.storage.publicPrefix('posts'));

  /** The columns a form decides, with the ones worked out from its text. */
  async columns(tx: Tx, dto: PostInputDto) {
    if ((await tx.postType.count({ where: { id: dto.typeId } })) === 0) {
      throw invalidField('typeId', 'Choose a type.');
    }
    const body = this.clean(dto.body);
    return {
      title: dto.title,
      typeId: dto.typeId,
      body,
      excerpt: excerptOf(body),
      readingTimeMinutes: readingTimeMinutes(body),
    };
  }

  async load(tx: Tx, id: string): Promise<PostRow> {
    const row = await tx.post.findFirst({
      where: { id, deletedAt: null },
      include: WITH_TYPE_AND_TAGS,
    });
    if (!row) throw postNotFound();
    return row;
  }

  async save(
    tx: Tx,
    id: string,
    dto: PostInputDto,
    more: { slug?: string } = {},
  ): Promise<PostRow> {
    await tx.post.update({
      where: { id },
      data: { ...(await this.columns(tx, dto)), ...more },
    });
    await this.setTags(tx, id, dto.tags);
    return this.load(tx, id);
  }

  async setTags(tx: Tx, postId: string, names: string[]): Promise<void> {
    const ids = await this.tags.ids(tx, names);
    await tx.postTag.deleteMany({ where: { postId, tagId: { notIn: ids } } });
    await tx.postTag.createMany({
      data: ids.map((tagId) => ({ postId, tagId })),
      skipDuplicates: true,
    });
  }

  assertReadable(body: string): void {
    if (isEmptyArticle(this.clean(body))) {
      throw invalidField('body', 'A post needs a text.');
    }
  }
}
