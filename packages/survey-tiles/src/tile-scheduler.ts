export type TileStatus = "queued" | "loading" | "ready" | "error" | "cancelled";

export interface TileRequest {
  id: string;
  layerId: string;
  tileKey: string;
  priority: number;
  status: TileStatus;
  cacheKey: string;
}

export interface TileQueueStats {
  queued: number;
  loading: number;
  ready: number;
}

export class TileScheduler {
  private queue: TileRequest[] = [];
  private concurrency = 4;

  enqueue(request: TileRequest): void {
    this.queue = this.queue.filter((r) => r.id !== request.id);
    this.queue.push(request);
    this.queue.sort((a, b) => b.priority - a.priority);
  }

  cancelLayer(layerId: string): void {
    this.queue = this.queue.filter((r) => r.layerId !== layerId);
  }

  setConcurrency(n: number): void {
    this.concurrency = Math.max(1, n);
  }

  getQueueStats(): TileQueueStats {
    return {
      queued: this.queue.filter((r) => r.status === "queued").length,
      loading: this.queue.filter((r) => r.status === "loading").length,
      ready: this.queue.filter((r) => r.status === "ready").length,
    };
  }

  /** Dequeue up to concurrency limit (loader attaches externally). */
  drain(): TileRequest[] {
    const loading = this.queue.filter((r) => r.status === "loading").length;
    const slots = Math.max(0, this.concurrency - loading);
    const next = this.queue.filter((r) => r.status === "queued").slice(0, slots);
    for (const r of next) r.status = "loading";
    return next;
  }
}
