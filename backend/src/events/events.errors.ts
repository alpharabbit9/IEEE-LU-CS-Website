import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorCode } from '../common/errors/error-codes.js';

export const eventNotFound = () =>
  new NotFoundException('This event does not exist or was archived.');
export const categoryNotFound = () =>
  new NotFoundException('This category does not exist.');
export const registrationNotFound = () =>
  new NotFoundException('This event does not take registrations.');
export const speakerNotFound = () =>
  new NotFoundException('This speaker does not exist or was removed.');

/** 409. Two categories with one name could not be told apart in a filter. */
export class EventCategoryExistsException extends ConflictException {
  constructor() {
    super({
      message: 'There is already a category with this name.',
      code: ErrorCode.EVENT_CATEGORY_EXISTS,
    });
  }
}

/** 422. A published event must say where it takes place (EVT-07). */
export class EventVenueRequiredException extends UnprocessableEntityException {
  constructor() {
    super({
      message:
        'A published event needs a venue, or must be marked as an online event.',
      code: ErrorCode.EVENT_VENUE_REQUIRED,
    });
  }
}

/** 422. Before it opens, or after the deadline. */
export class RegistrationNotOpenException extends UnprocessableEntityException {
  constructor() {
    super({
      message: 'Registration for this event is not open.',
      code: ErrorCode.EVENT_REGISTRATION_NOT_OPEN,
    });
  }
}

/** 409. The last seat went to someone else (EVT-14). */
export class EventCapacityReachedException extends ConflictException {
  constructor() {
    super({
      message: 'All places for this event are taken.',
      code: ErrorCode.EVENT_CAPACITY_REACHED,
    });
  }
}

/** 409. Same email, or same signed-in member. */
export class AlreadyRegisteredException extends ConflictException {
  constructor() {
    super({
      message: 'You are already registered for this event.',
      code: ErrorCode.EVENT_ALREADY_REGISTERED,
    });
  }
}

/** 409. The same person, in the same role, twice. Nothing of the request was saved. */
export class ParticipationExistsException extends ConflictException {
  constructor() {
    super({
      message: 'Someone in this selection already has this role at the event.',
      code: ErrorCode.EVENT_PARTICIPATION_EXISTS,
    });
  }
}
