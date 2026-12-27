import { Injectable, Module } from '@nestjs/common';

/**
 * Called by a service after it changed something the impact numbers count (HOME-13). It depends on
 * nothing, so the counted modules can use it although statistics depends on them (ADR 0037 §2).
 */
@Injectable()
export class StatisticsSignal {
  private current = 0;

  /** Goes up with every change. */
  get version(): number {
    return this.current;
  }

  /** After the transaction, never inside it: a count taken before the commit would be kept. */
  invalidate(): void {
    this.current += 1;
  }
}

@Module({ providers: [StatisticsSignal], exports: [StatisticsSignal] })
export class StatisticsSignalModule {}
