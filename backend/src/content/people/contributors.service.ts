import { Injectable } from '@nestjs/common';
import { invalidField } from '../../common/errors/app-exceptions.js';
import {
  type Byline,
  MemberCardsService,
} from '../../members/member-cards.service.js';
import { MemberLookupService } from '../../members/member-lookup.service.js';
import type { ContributorDto } from './contributor.dto.js';

interface Person {
  memberId: string | null;
  externalName: string | null;
}

/** The ordered people behind a project or publication. Nobody outside becomes a made-up member. */
@Injectable()
export class ContributorsService {
  constructor(
    private readonly lookup: MemberLookupService,
    private readonly cards: MemberCardsService,
  ) {}

  /** Checks a list from a form. `kept` were on it before and may have left the chapter since. */
  async checked<T extends ContributorDto>(
    field: string,
    people: readonly T[],
    kept: readonly (string | null)[] = [],
  ): Promise<(T & Person)[]> {
    const list = people.map((person) => ({
      ...person,
      memberId: person.memberId ?? null,
      externalName: person.externalName ?? null,
    }));
    if (
      list.some(
        ({ memberId, externalName }) =>
          (memberId === null) === (externalName === null),
      )
    ) {
      throw invalidField(
        field,
        'Each person is either a member or somebody else by name.',
      );
    }
    const ids = list.flatMap(({ memberId }) => memberId ?? []);
    if (new Set(ids).size !== ids.length) {
      throw invalidField(field, 'Somebody is on the list twice.');
    }
    const known = await this.lookup.liveIds(ids);
    if (ids.some((id) => !known.has(id) && !kept.includes(id))) {
      throw invalidField(field, 'One of these members does not exist.');
    }
    return list;
  }

  /** What visitors see of the members among these. */
  bylines(people: readonly Person[]): Promise<Map<string, Byline>> {
    return this.cards.bylines(people.flatMap(({ memberId }) => memberId ?? []));
  }

  /** Names for a form or a citation, in the given order. */
  async names(people: readonly Person[]): Promise<string[]> {
    const names = await this.lookup.namesByMemberIds(
      people.flatMap(({ memberId }) => memberId ?? []),
    );
    return people.map(
      ({ memberId, externalName }) =>
        externalName ?? names.get(memberId!)?.fullName ?? 'Unknown',
    );
  }
}

export const toPublicPerson = (
  person: Person,
  bylines: ReadonlyMap<string, Byline>,
): Byline =>
  person.memberId
    ? bylines.get(person.memberId)!
    : { slug: null, fullName: person.externalName!, photoUrl: null };
