import { Injectable } from '@nestjs/common';

/** The current time, as something a test can set (RD-17). */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
