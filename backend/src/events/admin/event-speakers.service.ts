import { Injectable } from '@nestjs/common';
import type { Principal } from '../../auth/principal.js';
import { Clock } from '../../common/clock.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import type { SpeakerInputDto } from '../dto/event-input.dto.js';
import type { AdminEventDto } from '../dto/event.dto.js';
import { EventChangesService } from '../event-changes.service.js';
import { type EventRecord, toAdminDto } from '../event-record.js';
import { invalidField } from '../../common/errors/app-exceptions.js';
import { speakerNotFound } from '../events.errors.js';
import { EventFilesService } from './event-files.service.js';

/** EVT-08. Speakers are members or guests; the name is stored either way. */
@Injectable()
export class EventSpeakersService {
  constructor(
    private readonly changes: EventChangesService,
    private readonly members: MemberLookupService,
    private readonly files: EventFilesService,
    private readonly clock: Clock,
  ) {}

  async add(
    principal: Principal,
    eventId: string,
    dto: SpeakerInputDto,
  ): Promise<AdminEventDto> {
    const data = await this.resolve(dto);
    const row = await this.changes.change(
      principal,
      eventId,
      (tx, { speakers }) =>
        tx.eventSpeaker.create({
          data: {
            ...data,
            eventId,
            displayOrder: (speakers.at(-1)?.displayOrder ?? -1) + 1,
          },
        }),
    );
    return toAdminDto(row, this.clock.now());
  }

  /** The whole speaker is sent; an empty field clears it. */
  async update(
    principal: Principal,
    eventId: string,
    speakerId: string,
    dto: SpeakerInputDto,
  ): Promise<AdminEventDto> {
    const data = await this.resolve(dto);
    const row = await this.changes.change(principal, eventId, (tx, before) => {
      find(before, speakerId);
      return tx.eventSpeaker.update({ where: { id: speakerId }, data });
    });
    return toAdminDto(row, this.clock.now());
  }

  async move(
    principal: Principal,
    eventId: string,
    speakerId: string,
    direction: 'up' | 'down',
  ): Promise<AdminEventDto> {
    const row = await this.changes.change(
      principal,
      eventId,
      async (tx, before) => {
        const ids = before.speakers.map(({ id }) => id);
        const from = ids.indexOf(find(before, speakerId).id);
        const to = from + (direction === 'up' ? -1 : 1);
        if (to < 0 || to >= ids.length) return;
        [ids[from], ids[to]] = [ids[to], ids[from]];
        for (const [displayOrder, id] of ids.entries()) {
          await tx.eventSpeaker.update({
            where: { id },
            data: { displayOrder },
          });
        }
      },
    );
    return toAdminDto(row, this.clock.now());
  }

  async remove(
    principal: Principal,
    eventId: string,
    speakerId: string,
  ): Promise<AdminEventDto> {
    let photoUrl: string | null = null;
    const row = await this.changes.change(principal, eventId, (tx, before) => {
      photoUrl = find(before, speakerId).photoUrl;
      return tx.eventSpeaker.delete({ where: { id: speakerId } });
    });
    await this.files.discard(photoUrl);
    return toAdminDto(row, this.clock.now());
  }

  setPhoto(
    principal: Principal,
    eventId: string,
    speakerId: string,
    file: Buffer | null,
  ): Promise<AdminEventDto> {
    return this.files.replace(principal, eventId, 'image', file, {
      current: (event) => find(event, speakerId).photoUrl,
      save: (tx, photoUrl) =>
        tx.eventSpeaker.update({
          where: { id: speakerId },
          data: { photoUrl },
        }),
    });
  }

  private async resolve(dto: SpeakerInputDto) {
    const memberId = dto.memberId ?? null;
    let name = dto.name ?? null;
    if (memberId) {
      const member = (await this.members.namesByMemberIds([memberId])).get(
        memberId,
      );
      if (!member)
        throw invalidField('memberId', 'This member does not exist.');
      name ??= member.fullName;
    }
    if (!name) throw invalidField('name', 'Enter the name of the speaker.');
    return {
      memberId,
      name,
      designation: dto.designation ?? null,
      profileUrl: dto.profileUrl ?? null,
    };
  }
}

function find(event: EventRecord, speakerId: string) {
  const speaker = event.speakers.find(({ id }) => id === speakerId);
  if (!speaker) throw speakerNotFound();
  return speaker;
}
