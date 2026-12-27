import { Injectable } from '@nestjs/common';
import { SiteSettingsService } from '../../settings/site-settings.service.js';

const FALLBACK =
  'IEEE Computer Society Leading University Student Branch Chapter';

/** The issuing chapter, as Site details has it. */
@Injectable()
export class ChapterName {
  constructor(private readonly settings: SiteSettingsService) {}

  async get(): Promise<string> {
    const { values } = await this.settings.getPublic();
    return values['chapter.name'] ?? FALLBACK;
  }
}
