import type { CacheManager } from "@survey/cache";
import type { TileScheduler, TileRequest } from "@survey/tiles";

export type TileFetchFn = (
  request: TileRequest,
  signal: AbortSignal,
) => Promise<ArrayBuffer>;

export class TileLoader {
  private inflight = new Map<string, Promise<ArrayBuffer>>();

  constructor(
    private readonly scheduler: TileScheduler,
    private readonly cache: CacheManager,
    private readonly fetchFn: TileFetchFn,
  ) {}

  async load(
    request: TileRequest,
    signal: AbortSignal = new AbortController().signal,
  ): Promise<ArrayBuffer> {
    const cached = await this.cache.get(request.cacheKey);
    if (cached) return cached;

    const existing = this.inflight.get(request.cacheKey);
    if (existing) return existing;

    this.scheduler.enqueue({ ...request, status: "queued" });
    const job = this.fetchFn(request, signal).finally(() => {
      this.inflight.delete(request.cacheKey);
    });
    this.inflight.set(request.cacheKey, job);
    return job;
  }

  /** Process queued tile requests up to scheduler concurrency. */
  async pump(signal: AbortSignal): Promise<void> {
    const batch = this.scheduler.drain();
    await Promise.all(
      batch.map(async (req) => {
        try {
          const data = await this.fetchFn(req, signal);
          await this.cache.putRasterTile(req.cacheKey, data);
          req.status = "ready";
        } catch {
          req.status = "error";
        }
      }),
    );
  }
}
