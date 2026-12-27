import { Injectable } from '@nestjs/common';
import type { ContentAdapter } from './content-adapter.js';

/** The content types that take part in reviews; each owning module registers its own at start-up. */
@Injectable()
export class ContentAdapters {
  private readonly byType = new Map<string, ContentAdapter>();

  register(adapter: ContentAdapter): void {
    this.byType.set(adapter.type, adapter);
  }

  of(type: string): ContentAdapter {
    const adapter = this.byType.get(type);
    if (!adapter) throw new Error(`No content type "${type}" is registered.`);
    return adapter;
  }

  all(): ContentAdapter[] {
    return [...this.byType.values()];
  }

  /** Titles by content id, across types. Content that is gone is absent. */
  async titles(
    rows: readonly { contentType: string; contentId: string }[],
  ): Promise<Map<string, string>> {
    const found = await Promise.all(
      this.all().map((adapter) =>
        adapter.titles(
          rows
            .filter(({ contentType }) => contentType === adapter.type)
            .map(({ contentId }) => contentId),
        ),
      ),
    );
    return new Map(found.flatMap((titles) => [...titles]));
  }
}
