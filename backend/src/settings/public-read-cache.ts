/**
 * Keeps one loaded value in process memory until a write invalidates it (plan.md Phase 08; one
 * backend instance, no Redis — AGENTS.md §6). A load that started before an invalidation is not
 * kept, so a read racing a write can never pin the old value.
 */
export class PublicReadCache<T> {
  private value: Promise<T> | null = null;
  private generation = 0;

  constructor(private readonly load: () => Promise<T>) {}

  get(): Promise<T> {
    if (this.value) return this.value;

    const startedAt = this.generation;
    const pending: Promise<T> = this.load().then(
      (loaded) => {
        if (this.generation !== startedAt && this.value === pending) {
          this.value = null;
        }
        return loaded;
      },
      (error: unknown) => {
        // Never keep a failure.
        if (this.value === pending) this.value = null;
        throw error;
      },
    );
    this.value = pending;
    return pending;
  }

  invalidate(): void {
    this.generation += 1;
    this.value = null;
  }
}
